"""anime-offline-database dosyasını inceler: hiçbir dosya yazmaz, sadece sayıları ekrana basar.

Kullanım:
    python scripts/inspect_anime_offline.py <dosya>

<dosya>, projenin GitHub "Releases" sayfasındaki "latest" sürümden indirilen dosyalardan biri olabilir:
    anime-offline-database-minified.json   (ya da .json.zst)
    anime-offline-database.jsonl           (ya da .jsonl.zst)
.zst dosyaları için önce `pip install zstandard` gerekir; olmazsa dosyayı açıp açılmış hâlini ver.

Amaç: kataloğa almadan önce verinin içeriğini görmek (lisans, tür dağılımı, yetişkin içerik işaretleri, çift kayıtlar).
"""

import io
import json
import sys
from collections import Counter
from pathlib import Path
from typing import TextIO
from urllib.parse import urlparse

# Yetişkin içerik veri setinde ayrı bir alan olarak yok; sadece düzenlenmemiş etiketler var.
# Bu sözcükleri içeren etiketleri listeleyip gerçek yazımlarını görürüz.
ADULT_TAG_KEYWORDS = ("hentai", "erot", "porn", "ecchi", "nudity", "sex", "lewd", "explicit")
STRICT_ADULT_TAGS = ("hentai", "erotica", "pornography")
# Kısıtlanıp kısıtlanmayacağına örneklere bakarak karar verilecek gri alan etiketleri.
CANDIDATE_ADULT_TAGS = ("borderline porn", "plot with porn", "sex", "erotic game", "eroticism", "nudity", "public sex", "group sex", "sex toys", "erotic torture", "sexual abuse")
MINIMUM_SOURCES_FOR_CONFIDENCE = 2
SAMPLE_SIZE = 5
TOP_TAG_COUNT = 30
DUPLICATE_EXAMPLE_COUNT = 10


def open_text(path: Path) -> TextIO:
    if path.suffix != ".zst":
        return path.open(encoding="utf-8")
    try:
        import zstandard
    except ImportError:
        sys.exit("Bu dosya .zst ile sıkıştırılmış. Önce `pip install zstandard` çalıştır ya da dosyayı açıp açılmış hâlini ver.")
    reader = zstandard.ZstdDecompressor().stream_reader(path.open("rb"))
    return io.TextIOWrapper(io.BufferedReader(reader), encoding="utf-8")


def read_dataset(path: Path) -> tuple[dict, list[dict]]:
    """(üst bilgi, anime listesi) döndürür. Hem .json hem .jsonl biçimini okur."""
    format_name = path.name.removesuffix(".zst")
    with open_text(path) as source:
        if format_name.endswith(".jsonl"):
            lines = [json.loads(line) for line in source if line.strip()]
            return lines[0], lines[1:]  # ilk satır üst bilgidir
        root = json.load(source)
        return {key: value for key, value in root.items() if key != "data"}, root["data"]


def print_overview(metadata: dict, animes: list[dict]) -> None:
    license_info = metadata.get("license", {})
    print(f"Kayıt sayısı: {len(animes)}")
    print(f"Son güncelleme: {metadata.get('lastUpdate', 'bilinmiyor')}")
    print(f"Lisans: {license_info.get('name', 'bilinmiyor')}")
    print(f"Lisans bağlantısı: {license_info.get('url', 'bilinmiyor')}")


def print_counter(title: str, counter: Counter) -> None:
    print(f"\n{title}")
    for value, count in counter.most_common():
        print(f"  {value}: {count}")


def print_years(animes: list[dict]) -> None:
    years = [anime["animeSeason"]["year"] for anime in animes if anime.get("animeSeason", {}).get("year")]
    if not years:
        print("\nYılı bilinen kayıt yok.")
        return
    print(f"\nYılı bilinen: {len(years)} / {len(animes)}  (aralık: {min(years)}-{max(years)})")
    by_decade = Counter(f"{year // 10 * 10}'ler" for year in years)
    for decade, count in sorted(by_decade.items()):
        print(f"  {decade}: {count}")


def print_quality(animes: list[dict]) -> None:
    with_score = sum(1 for anime in animes if anime.get("score"))
    zero_episodes = sum(1 for anime in animes if anime.get("episodes", 0) == 0)
    single_source = sum(1 for anime in animes if len(anime.get("sources", [])) == 1)
    empty_title = sum(1 for anime in animes if not anime.get("title", "").strip())
    print(f"\nPuanı olan: {with_score}")
    print(f"Bölüm sayısı 0 (bilinmiyor): {zero_episodes}")
    print(f"Tek kaynaklı (çapraz doğrulanmamış): {single_source}")
    print(f"Adı boş: {empty_title}")
    provider_counts = Counter(urlparse(url).netloc for anime in animes for url in anime.get("sources", []))
    print("Kaynak sitelerde kayıt sayısı:")
    for provider, count in provider_counts.most_common(6):
        print(f"  {provider}: {count}")


def print_adult_signals(animes: list[dict]) -> None:
    tag_counts = Counter(tag for anime in animes for tag in anime.get("tags", []))
    related_tags = Counter({tag: count for tag, count in tag_counts.items() if any(word in tag for word in ADULT_TAG_KEYWORDS)})
    print(f"\nYetişkin içerikle ilgili olabilecek etiketler (ilk {TOP_TAG_COUNT}):")
    for tag, count in related_tags.most_common(TOP_TAG_COUNT):
        print(f"  {tag}: {count}")

    strict = [anime for anime in animes if any(tag in anime.get("tags", []) for tag in STRICT_ADULT_TAGS)]
    strict_ids = {id(anime) for anime in strict}  # kayıtları tek tek karşılaştırmak yerine kimlikle (hızlı)
    ecchi_only = [anime for anime in animes if "ecchi" in anime.get("tags", []) and id(anime) not in strict_ids]
    print(f"\n{'/'.join(STRICT_ADULT_TAGS)} etiketlerinden en az biri olan: {len(strict)}")
    print(f"Sadece ecchi etiketli (yukarıdakiler hariç): {len(ecchi_only)}")
    print(f"\nÖrnek kayıtlar ({'/'.join(STRICT_ADULT_TAGS)}, ilk {SAMPLE_SIZE}):")
    for anime in strict[:SAMPLE_SIZE]:
        print(f"  {anime['title']} ({anime.get('type', '?')}, {anime.get('animeSeason', {}).get('year', '?')})")


def has_any_tag(anime: dict, tags: tuple[str, ...]) -> bool:
    return any(tag in anime.get("tags", []) for tag in tags)


def print_candidate_tags(animes: list[dict]) -> None:
    """Gri alan etiketlerinin, kesin yetişkin etiketlerinin DIŞINDA kaç kaydı yakalayacağını ve örneklerini gösterir."""
    print("\nGri alan etiketleri (kesin yetişkin etiketlerinin DIŞINDA yeni yakalanan kayıtlar):")
    for tag in CANDIDATE_ADULT_TAGS:
        with_tag = [anime for anime in animes if tag in anime.get("tags", [])]
        newly_caught = [anime for anime in with_tag if not has_any_tag(anime, STRICT_ADULT_TAGS)]
        print(f"\n  [{tag}] toplam {len(with_tag)}, yeni yakalanan {len(newly_caught)}")
        step = max(1, len(newly_caught) // SAMPLE_SIZE)  # örnekler listeye yayılsın diye aralıklı seçilir
        for anime in newly_caught[::step][:SAMPLE_SIZE]:
            print(f"    {anime['title']} ({anime.get('type', '?')}, {anime.get('animeSeason', {}).get('year', '?')})")


def is_well_sourced(anime: dict) -> bool:
    return len(anime.get("sources", [])) >= MINIMUM_SOURCES_FOR_CONFIDENCE


def print_scope_table(animes: list[dict]) -> None:
    """Her tür için: toplam, puanlı, çok kaynaklı, kalite süzgecinden geçen (puanlı ya da çok kaynaklı) ve yetişkin etiketli sayısı."""
    print("\nKapsam tablosu (tür: toplam | puanlı | çok kaynaklı | kalite süzgecinden geçen | kesin yetişkin etiketli):")
    for anime_type in sorted({anime.get("type", "?") for anime in animes}):
        group = [anime for anime in animes if anime.get("type", "?") == anime_type]
        scored = sum(1 for anime in group if anime.get("score"))
        well_sourced = sum(1 for anime in group if is_well_sourced(anime))
        passing = sum(1 for anime in group if anime.get("score") or is_well_sourced(anime))
        adult = sum(1 for anime in group if has_any_tag(anime, STRICT_ADULT_TAGS))
        print(f"  {anime_type}: {len(group)} | {scored} | {well_sourced} | {passing} | {adult}")
    non_special = [a for a in animes if a.get("type") not in ("SPECIAL", "UNKNOWN")]
    scored_specials = [a for a in animes if a.get("type") == "SPECIAL" and a.get("score")]
    print(f"\nTV+MOVIE+OVA+ONA tümü: {len(non_special)}; bunlara puanlı SPECIAL eklenirse: {len(non_special) + len(scored_specials)}")


def print_duplicates(animes: list[dict]) -> None:
    key_counts = Counter((anime["title"].casefold(), anime.get("type"), anime.get("animeSeason", {}).get("year")) for anime in animes)
    duplicates = [(key, count) for key, count in key_counts.items() if count > 1]
    print(f"\nAynı ad + tür + yıl ile birden fazla kayıt: {len(duplicates)} grup")
    for (title, anime_type, year), count in duplicates[:DUPLICATE_EXAMPLE_COUNT]:
        print(f"  {title} ({anime_type}, {year}): {count} kayıt")


def main() -> None:
    if len(sys.argv) < 2:
        sys.exit("Kullanım: python scripts/inspect_anime_offline.py <dosya>")
    path = Path(sys.argv[1])
    if not path.is_file():
        sys.exit(f"Dosya bulunamadı: {path}")

    metadata, animes = read_dataset(path)
    print_overview(metadata, animes)
    print_counter("Tür dağılımı:", Counter(anime.get("type", "?") for anime in animes))
    print_counter("Durum dağılımı:", Counter(anime.get("status", "?") for anime in animes))
    print_years(animes)
    print_quality(animes)
    print_adult_signals(animes)
    print_candidate_tags(animes)
    print_scope_table(animes)
    print_duplicates(animes)


if __name__ == "__main__":
    main()
