"""anime-offline-database dosyasından AniVN `works` tablosuna yüklenecek CSV dosyasını üretir.

Kullanım:
    python scripts/anime_offline_to_csv.py <dosya> [çıktı.csv]

<dosya>: anime-offline-database-minified.json (ya da .jsonl; .zst için `pip install zstandard` gerekir).

Alınan veri: kaynak kimliği, ad, orijinal ad (Japonca), diğer adlar, puan, yıl, bölüm sayısı, tür,
yetişkin içerik işareti, arama sıralaması ve kapak adresi. Kapak görselleri kopyalanmaz; sadece kaynak sitedeki
adresi tutulur. Yetişkin işaretli eserlerin kapağı ve veri setinin "resim yok" yer tutucusu alınmaz.

Kurallar:
  * UNKNOWN türü alınmaz.
  * Kalite süzgeci: puanı olan ya da en az 2 kaynağı olan kayıtlar alınır; devam eden ve yakında çıkacak kayıtlar
    süzgeçten bağımsız alınır.
  * Aynı ad + tür + yıl ile birden fazla kayıt varsa kaynağı en çok olan kalır.
  * Yetişkin içerik: düzenlenmemiş etiketlerden ADULT_TAGS içindekilerden biri varsa işaretlenir.
    `ecchi`, `nudity`, `erotic game`, `sexual abuse` bilerek DIŞARIDA bırakıldı (13+ kullanıcılara açık).
"""

import csv
import re
import sys
from collections import Counter
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from inspect_anime_offline import read_dataset

# --- Ayarlar -----------------------------------------------------------------
ADULT_TAGS = ("hentai", "erotica", "pornography", "borderline porn", "sex", "eroticism")
EXCLUDED_TYPES = ("UNKNOWN",)
ALWAYS_KEPT_STATUSES = ("ONGOING", "UPCOMING")
MINIMUM_SOURCES_FOR_CONFIDENCE = 2
MAX_ALTERNATIVE_TITLES = 15
MAX_ALTERNATIVE_TITLES_LENGTH = 600
ALTERNATIVE_TITLE_SEPARATOR = " | "
SOURCES_WEIGHT = 1000  # arama sıralaması: kaynak sayısı x 1000 + puan x 10
SCORE_WEIGHT = 10
MINIMUM_RATING, MAXIMUM_RATING = 1, 10  # works.average_rating sınırları
MAX_COVER_URL_LENGTH = 500  # works.cover_url sınırı (016_kapak_adresi.sql)
PLACEHOLDER_COVER_MARKERS = ("no_pic", "no-pic", "nopic")  # veri setinin "resim yok" görselleri
PLACEHOLDER_COVER_HOSTS = ("raw.githubusercontent.com",)
TOP_COVER_HOST_COUNT = 8
COLLISION_EXAMPLE_COUNT = 10
COLLISION_SOURCE_PREVIEW_COUNT = 3
WORK_TYPE = "anime"
JAPANESE_CHARACTERS = re.compile(r"[\u3040-\u30ff\u4e00-\u9fff]")
FILE_NAME_LIKE = re.compile(r"\.(php|html?|aspx?)$", re.IGNORECASE)  # 'anime.php' gibi bir dosya adı kimlik değildir

# Kaynak sitesi -> kimliğin başına yazılacak kısa ad. Sıra, birden fazla kaynağı olan animede tercih sırasıdır.
# Listede olmayan siteler de elenmez: sitenin adından (harfler) bir ön ek üretilir ve tercih sırasında sona konur.
SOURCE_PREFIXES = {
    "myanimelist.net": "mal",
    "anilist.co": "anilist",
    "kitsu.app": "kitsu",
    "anidb.net": "anidb",
    "anisearch.com": "anisearch",
    "anime-planet.com": "animeplanet",
    "livechart.me": "livechart",
    "notify.moe": "notify",
    "simkl.com": "simkl",
    "animenewsnetwork.com": "animenewsnetwork",
}

CSV_COLUMNS = [
    "type", "anime_source_id", "title", "original_title", "alternative_titles", "average_rating",
    "vote_count", "is_adult_content", "release_year", "episodes", "anime_format", "sort_weight", "cover_url",
]


# --- Alanları dönüştürme -----------------------------------------------------
def source_prefix(host: str) -> str | None:
    """Sitenin kısa adı: listedeyse oradaki, değilse alan adının ana kısmındaki harfler (örn. 'example.org' -> 'example')."""
    host = host.removeprefix("www.")
    if host in SOURCE_PREFIXES:
        return SOURCE_PREFIXES[host]
    main_label = host.split(".")[-2] if host.count(".") >= 1 else host
    return re.sub(r"[^a-z]", "", main_label.lower()) or None


def source_id_from_url(url: str) -> str | None:
    """Adresten kimliği alır. Kimlik sorgu kısmında olabilir ('...anime.php?id=896'), yoksa yoldan alınır."""
    parsed = urlparse(url)
    query_ids = parse_qs(parsed.query).get("id")
    if query_ids and query_ids[0].strip():
        return query_ids[0].strip()
    path_id = source_id_from_path(parsed.path)
    return None if path_id and FILE_NAME_LIKE.search(path_id) else path_id


def source_id_from_path(path: str) -> str | None:
    """'/anime/1535' ya da '/anime/38489/ad' gibi yollardan kimliği alır: 'anime'den sonraki parça, yoksa son parça."""
    segments = [segment for segment in path.split("/") if segment]
    if "anime" in segments:
        position = segments.index("anime") + 1
        return segments[position] if position < len(segments) else None  # 'anime'den sonra bir şey yoksa kimlik yok
    return segments[-1] if segments else None


def choose_source_id(sources: list[str]) -> str | None:
    """Tercih sırasına göre ilk kaynaktan 'mal:1535' gibi bir kimlik üretir; kullanılabilir hiç kaynak yoksa None."""
    ids_by_prefix: dict[str, str] = {}
    for url in sources:
        prefix = source_prefix(urlparse(url).netloc)
        source_id = source_id_from_url(url)
        if prefix and source_id:
            ids_by_prefix.setdefault(prefix, source_id)
    known_first = [prefix for prefix in SOURCE_PREFIXES.values() if prefix in ids_by_prefix]
    others = [prefix for prefix in ids_by_prefix if prefix not in SOURCE_PREFIXES.values()]
    for prefix in known_first + others:
        return f"{prefix}:{ids_by_prefix[prefix]}"
    return None


def choose_rating(score: object) -> float | None:
    """Birleşik puandan 1-10 aralığında bir ortalama seçer; yoksa ya da aralık dışındaysa None."""
    if isinstance(score, dict):
        score = next((score[key] for key in ("arithmeticMean", "arithmeticGeometricMean", "median") if score.get(key)), None)
    if not isinstance(score, (int, float)) or not MINIMUM_RATING <= score <= MAXIMUM_RATING:
        return None
    return round(float(score), 2)


def split_titles(title: str, synonyms: list[str]) -> tuple[str | None, str | None]:
    """(orijinal ad, diğer adlar): orijinal ad ilk Japonca yazılı eş anlamlıdır; diğer adlar tekrarsız ve sınırlıdır."""
    original_title = next((synonym for synonym in synonyms if JAPANESE_CHARACTERS.search(synonym)), None)
    seen = {title.casefold()}
    alternatives = []
    for synonym in synonyms:
        key = synonym.casefold()
        if key in seen or not synonym.strip():
            continue
        seen.add(key)
        alternatives.append(synonym.strip())
    joined = ALTERNATIVE_TITLE_SEPARATOR.join(alternatives[:MAX_ALTERNATIVE_TITLES])[:MAX_ALTERNATIVE_TITLES_LENGTH]
    return original_title, joined or None


def raw_cover_url(anime: dict) -> str | None:
    return anime.get("picture") or anime.get("thumbnail") or None


def is_placeholder_cover(url: str) -> bool:
    parsed = urlparse(url)
    return parsed.netloc in PLACEHOLDER_COVER_HOSTS or any(marker in url.lower() for marker in PLACEHOLDER_COVER_MARKERS)


def choose_cover_url(anime: dict, is_adult_work: bool) -> str | None:
    """Kapak adresi: sadece https, makul uzunlukta, yer tutucu olmayan ve yetişkin içerikli olmayan eserlerde."""
    url = raw_cover_url(anime)
    if is_adult_work or not url or not url.startswith("https://") or len(url) > MAX_COVER_URL_LENGTH or is_placeholder_cover(url):
        return None
    return url


def is_adult(anime: dict) -> bool:
    return any(tag in anime.get("tags", []) for tag in ADULT_TAGS)


def passes_quality_filter(anime: dict) -> bool:
    if anime.get("status") in ALWAYS_KEPT_STATUSES:
        return True
    return bool(anime.get("score")) or len(anime.get("sources", [])) >= MINIMUM_SOURCES_FOR_CONFIDENCE


def deduplicate(animes: list[dict]) -> tuple[list[dict], int]:
    """Aynı ad + tür + yıl ile birden fazla kayıttan kaynağı en çok olanı tutar. (kalanlar, atılan sayısı)"""
    best_by_key: dict[tuple, dict] = {}
    for anime in animes:
        key = (anime["title"].casefold(), anime.get("type"), anime.get("animeSeason", {}).get("year"))
        current = best_by_key.get(key)
        if current is None or len(anime.get("sources", [])) > len(current.get("sources", [])):
            best_by_key[key] = anime
    return list(best_by_key.values()), len(animes) - len(best_by_key)


# --- Ana akış ----------------------------------------------------------------
def to_row(anime: dict, source_id: str) -> dict:
    original_title, alternative_titles = split_titles(anime["title"], anime.get("synonyms", []))
    rating = choose_rating(anime.get("score"))
    adult = is_adult(anime)
    return {
        "type": WORK_TYPE,
        "anime_source_id": source_id,
        "title": anime["title"].strip(),
        "original_title": original_title,
        "alternative_titles": alternative_titles,
        "average_rating": rating,
        "vote_count": 0,  # veri setinde oy sayısı yok
        "is_adult_content": "true" if adult else "false",
        "release_year": anime.get("animeSeason", {}).get("year"),
        "episodes": anime.get("episodes") or None,  # 0 = bilinmiyor
        "anime_format": anime["type"],
        "sort_weight": len(anime.get("sources", [])) * SOURCES_WEIGHT + round((rating or 0) * SCORE_WEIGHT),
        "cover_url": choose_cover_url(anime, adult),
    }


def build_rows(animes: list[dict]) -> tuple[list[dict], Counter, list[tuple[str, dict, dict]]]:
    """(satırlar, özet sayıları, kaynak kimliği çakışmaları). Çakışma: (kimlik, tutulan anime, atlanan anime)."""
    summary = Counter()
    collisions: list[tuple[str, dict, dict]] = []
    summary["veri setindeki kayıt"] = len(animes)

    candidates = [anime for anime in animes if anime.get("type") not in EXCLUDED_TYPES and anime["title"].strip()]
    summary["türü UNKNOWN ya da adı boş olduğu için atlanan"] = len(animes) - len(candidates)

    kept = [anime for anime in candidates if passes_quality_filter(anime)]
    summary["kalite süzgecinden elenen"] = len(candidates) - len(kept)
    summary["süzgeçten bağımsız alınan (devam eden/yakında çıkacak)"] = sum(
        1 for anime in kept if anime.get("status") in ALWAYS_KEPT_STATUSES and not (anime.get("score") or len(anime.get("sources", [])) >= MINIMUM_SOURCES_FOR_CONFIDENCE)
    )

    kept, duplicate_count = deduplicate(kept)
    summary["çift kayıt olarak atılan"] = duplicate_count

    rows, written_by_source_id = [], {}
    for anime in kept:
        source_id = choose_source_id(anime.get("sources", []))
        if source_id is None:
            summary["kullanılabilir kaynak adresi olmadığı için atlanan"] += 1
        elif source_id in written_by_source_id:
            summary["kaynak kimliği çakıştığı için atlanan"] += 1
            summary[f"  çakışan kimliğin ön eki: {source_id.split(':')[0]}"] += 1
            collisions.append((source_id, written_by_source_id[source_id], anime))
        else:
            written_by_source_id[source_id] = anime
            rows.append(to_row(anime, source_id))
            if source_id.split(":")[0] not in SOURCE_PREFIXES.values():
                summary["listede olmayan bir siteden kimlik alınan"] += 1

    summary["TOPLAM yazılan"] = len(rows)
    summary["puanı olan"] = sum(1 for row in rows if row["average_rating"] is not None)
    summary["orijinal adı (Japonca) olan"] = sum(1 for row in rows if row["original_title"])
    summary["yetişkin içerik işaretli"] = sum(1 for row in rows if row["is_adult_content"] == "true")
    summary["kapak adresi olan"] = sum(1 for row in rows if row["cover_url"])
    kept_by_source_id = {choose_source_id(anime.get("sources", [])): anime for anime in kept}
    summary["kapağı olmayan: yetişkin içerik olduğu için"] = sum(
        1 for row in rows if row["is_adult_content"] == "true" and raw_cover_url(kept_by_source_id[row["anime_source_id"]])
    )
    summary["kapağı olmayan: resim yok yer tutucusu"] = sum(
        1 for row in rows if (url := raw_cover_url(kept_by_source_id[row["anime_source_id"]])) and is_placeholder_cover(url)
    )
    summary["kapağı olmayan: https olmayan/çok uzun adres"] = sum(
        1 for row in rows
        if (url := raw_cover_url(kept_by_source_id[row["anime_source_id"]]))
        and row["is_adult_content"] == "false" and not is_placeholder_cover(url)
        and (not url.startswith("https://") or len(url) > MAX_COVER_URL_LENGTH)
    )
    for host, count in Counter(urlparse(row["cover_url"]).netloc for row in rows if row["cover_url"]).most_common(TOP_COVER_HOST_COUNT):
        summary[f"kapak sunucusu {host}"] = count
    for anime_format, count in Counter(row["anime_format"] for row in rows).most_common():
        summary[f"tür {anime_format}"] = count
    return rows, summary, collisions


def describe_for_collision(anime: dict) -> str:
    sources = anime.get("sources", [])
    preview = ", ".join(sources[:COLLISION_SOURCE_PREVIEW_COUNT]) + (" ..." if len(sources) > COLLISION_SOURCE_PREVIEW_COUNT else "")
    return f"{anime['title']} ({anime.get('type', '?')}, {anime.get('animeSeason', {}).get('year', '?')}) kaynaklar: {preview}"


def print_collision_examples(collisions: list[tuple[str, dict, dict]]) -> None:
    if not collisions:
        return
    print(f"\nKaynak kimliği çakışması örnekleri (ilk {COLLISION_EXAMPLE_COUNT}, listeye yayılmış):")
    step = max(1, len(collisions) // COLLISION_EXAMPLE_COUNT)
    for source_id, kept_anime, skipped_anime in collisions[::step][:COLLISION_EXAMPLE_COUNT]:
        print(f"  {source_id}")
        print(f"    kalan : {describe_for_collision(kept_anime)}")
        print(f"    atlanan: {describe_for_collision(skipped_anime)}")


def write_csv(rows: list[dict], output_path: Path) -> None:
    with open(output_path, "w", encoding="utf-8", newline="") as output_file:
        writer = csv.DictWriter(output_file, fieldnames=CSV_COLUMNS)
        writer.writeheader()
        writer.writerows(rows)


def main() -> None:
    if len(sys.argv) < 2:
        sys.exit("Kullanım: python scripts/anime_offline_to_csv.py <dosya> [çıktı.csv]")
    input_path = Path(sys.argv[1])
    output_path = Path(sys.argv[2]) if len(sys.argv) > 2 else Path("works_anime.csv")
    if not input_path.is_file():
        sys.exit(f"Dosya bulunamadı: {input_path}")

    _, animes = read_dataset(input_path)
    rows, summary, collisions = build_rows(animes)
    write_csv(rows, output_path)

    print(f"Yazıldı: {output_path}")
    for label, count in summary.items():
        print(f"  {label}: {count}")
    print_collision_examples(collisions)


if __name__ == "__main__":
    main()
