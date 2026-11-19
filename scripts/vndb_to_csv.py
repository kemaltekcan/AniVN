"""VNDB dökümünden AniVN `works` tablosuna yüklenecek CSV dosyasını üretir.

Kullanım:
    python scripts/vndb_to_csv.py <açılmış döküm klasörü> [çıktı.csv]

Alınan veri: VNDB kimliği, romaji ad, orijinal ad, ortalama puan, oy sayısı,
kapak kimliği (sadece güvenli görseller) ve yetişkin içerik işareti.
Açıklamalar, sürümler, kullanıcı verileri ve anime tablosu (CC-BY-NC-SA) alınmaz.
Sürüm tabloları sadece yetişkin içerik işaretini hesaplamak için okunur.
"""

import csv
import sys
from collections import Counter, defaultdict
from pathlib import Path

from vndb_copy_format import read_column_names_by_table, read_table_rows

# --- Ayarlar -----------------------------------------------------------------
# VNDB puanları ve görsel oyları 100 ile çarpılmış tam sayı olarak saklar
# (örn. puan 578 = 5.78; görsel "cinsellik" ortalaması 0-200 = 0.0-2.0).
RATING_SCALE_DIVISOR = 100
MINIMUM_IMAGE_VOTES = 2
MAXIMUM_SAFE_SEXUAL_AVERAGE = 40
MAXIMUM_SAFE_VIOLENCE_AVERAGE = 40
ADULT_MINIMUM_AGE = 18
WORK_TYPE = "visual_novel"

CSV_COLUMNS = [
    "type", "vndb_id", "title", "original_title",
    "average_rating", "vote_count", "cover_image_id", "is_adult_content", "sort_weight",
]


# --- Yetişkin içerik ---------------------------------------------------------
def is_adult_release(release: dict[str, str | None]) -> bool:
    """Sürüm yetişkin içerikli (has_ero) ya da 18+ yaş sınırlı mı?"""
    has_adult_age_limit = release["minage"] is not None and int(release["minage"]) >= ADULT_MINIMUM_AGE
    return release["has_ero"] == "t" or has_adult_age_limit


def find_adult_vn_ids(dump_folder: Path, schema: dict[str, list[str]]) -> set[str]:
    """TÜM sürümleri yetişkin içerikli (has_ero) ya da 18+ olan VN'ler.

    Hiç sürümü olmayan VN yetişkin sayılmaz. Bir VN'nin yetişkin içeriksiz
    (örn. tüm yaşlara uygun) en az bir sürümü varsa herkese görünür kalır.
    """
    adult_release_ids = {
        release["id"]
        for release in read_table_rows(dump_folder, "releases", ["id", "has_ero", "minage"], schema)
        if is_adult_release(release)
    }

    release_count_by_vn: Counter = Counter()
    adult_release_count_by_vn: Counter = Counter()
    for link in read_table_rows(dump_folder, "releases_vn", ["id", "vid"], schema):
        release_count_by_vn[link["vid"]] += 1
        if link["id"] in adult_release_ids:
            adult_release_count_by_vn[link["vid"]] += 1

    return {
        vn_id
        for vn_id, release_count in release_count_by_vn.items()
        if adult_release_count_by_vn[vn_id] == release_count
    }


# --- Adlar -------------------------------------------------------------------
def read_titles_by_vn(dump_folder: Path, schema: dict[str, list[str]]) -> dict[str, dict[str, dict]]:
    titles_by_vn: dict[str, dict[str, dict]] = defaultdict(dict)
    for row in read_table_rows(dump_folder, "vn_titles", ["id", "lang", "title", "latin"], schema):
        titles_by_vn[row["id"]][row["lang"]] = {"title": row["title"], "latin": row["latin"]}
    return titles_by_vn


def choose_names(titles_by_language: dict[str, dict], original_language: str) -> tuple[str | None, str | None]:
    """(gösterilecek romaji ad, orijinal ad). Ad bulunamazsa (None, None)."""
    original = titles_by_language.get(original_language) or titles_by_language.get("en")
    if original is None and titles_by_language:
        original = next(iter(titles_by_language.values()))
    if original is None:
        return None, None

    display_title = original["latin"] or original["title"]
    original_title = original["title"] if original["title"] != display_title else None
    return display_title, original_title


# --- Puan --------------------------------------------------------------------
def convert_average_rating(raw_average: str | None, vote_count: int) -> float | None:
    if raw_average is None or vote_count == 0:
        return None
    rating = int(raw_average) / RATING_SCALE_DIVISOR
    return round(rating, 2) if 1 <= rating <= 10 else None


# --- Kapak -------------------------------------------------------------------
def read_safe_image_ids(dump_folder: Path, schema: dict[str, list[str]]) -> set[str]:
    columns = ["id", "c_votecount", "c_sexual_avg", "c_violence_avg"]
    return {
        image["id"]
        for image in read_table_rows(dump_folder, "images", columns, schema)
        if int(image["c_votecount"]) >= MINIMUM_IMAGE_VOTES
        and int(image["c_sexual_avg"]) <= MAXIMUM_SAFE_SEXUAL_AVERAGE
        and int(image["c_violence_avg"]) <= MAXIMUM_SAFE_VIOLENCE_AVERAGE
    }


def choose_cover_image_id(image_id: str | None, cached_image_id: str | None, safe_image_ids: set[str]) -> str | None:
    cover_id = image_id or cached_image_id
    return cover_id if cover_id in safe_image_ids else None


# --- Ana akış ----------------------------------------------------------------
def build_work_rows(dump_folder: Path) -> tuple[list[dict], Counter]:
    schema = read_column_names_by_table(dump_folder)
    titles_by_vn = read_titles_by_vn(dump_folder, schema)
    adult_vn_ids = find_adult_vn_ids(dump_folder, schema)
    safe_image_ids = read_safe_image_ids(dump_folder, schema)

    work_rows = []
    summary = Counter()
    vn_columns = ["id", "image", "c_image", "olang", "c_votecount", "c_average"]
    for vn in read_table_rows(dump_folder, "vn", vn_columns, schema):
        display_title, original_title = choose_names(titles_by_vn.get(vn["id"], {}), vn["olang"])
        if display_title is None:
            summary["adı olmadığı için atlanan"] += 1
            continue

        vote_count = int(vn["c_votecount"])
        cover_image_id = choose_cover_image_id(vn["image"], vn["c_image"], safe_image_ids)
        is_adult = vn["id"] in adult_vn_ids

        work_rows.append({
            "type": WORK_TYPE,
            "vndb_id": vn["id"],
            "title": display_title,
            "original_title": original_title,
            "average_rating": convert_average_rating(vn["c_average"], vote_count),
            "vote_count": vote_count,
            "cover_image_id": cover_image_id,
            "is_adult_content": "true" if is_adult else "false",
            "sort_weight": vote_count,  # arama sıralaması VN'lerde oy sayısıdır (015_anime_katalogu.sql)
        })
        summary["toplam eser"] += 1
        summary["puanı olan"] += work_rows[-1]["average_rating"] is not None
        summary["kapağı güvenli bulunup kaydedilen"] += cover_image_id is not None
        summary["yetişkin içerik işaretli"] += is_adult
    return work_rows, summary


def write_csv(work_rows: list[dict], output_path: Path) -> None:
    with open(output_path, "w", encoding="utf-8", newline="") as output_file:
        writer = csv.DictWriter(output_file, fieldnames=CSV_COLUMNS)
        writer.writeheader()
        writer.writerows(work_rows)


def main() -> None:
    if len(sys.argv) < 2:
        sys.exit("Kullanım: python scripts/vndb_to_csv.py <açılmış döküm klasörü> [çıktı.csv]")
    dump_folder = Path(sys.argv[1])
    output_path = Path(sys.argv[2]) if len(sys.argv) > 2 else Path("works_vndb.csv")

    work_rows, summary = build_work_rows(dump_folder)
    write_csv(work_rows, output_path)

    print(f"Yazıldı: {output_path}")
    for label, count in summary.items():
        print(f"  {label}: {count}")


if __name__ == "__main__":
    main()
