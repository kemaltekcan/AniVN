"""Farklı "yetişkin içerik" kurallarının kaç VN'yi işaretleyeceğini sayar.

Kullanım:
    python scripts/count_adult_rules.py <açılmış döküm klasörü>

Hiçbir dosya yazmaz, sadece sayıları ekrana basar. Karar vermek için kullanılır.
Kurallar iki ölçütü karşılaştırır:
  - has_ero: sürüm açık cinsel içerik taşıyor
  - 18+: sürümün yaş sınırı 18 ya da üstü
"""

import sys
from collections import defaultdict
from pathlib import Path

from vndb_copy_format import read_column_names_by_table, read_table_rows
from vndb_to_csv import ADULT_MINIMUM_AGE

POPULAR_VOTE_COUNT = 10


def has_explicit_content(release: dict) -> bool:
    return release["has_ero"] == "t"


def has_adult_age_limit(release: dict) -> bool:
    return release["minage"] is not None and int(release["minage"]) >= ADULT_MINIMUM_AGE


def has_either(release: dict) -> bool:
    return has_explicit_content(release) or has_adult_age_limit(release)


# (kural adı, sürüm ölçütü) çiftleri
CRITERIA = [
    ("has_ero ya da 18+ (şu anki ölçüt)", has_either),
    ("sadece has_ero", has_explicit_content),
    ("sadece 18+ yaş sınırı", has_adult_age_limit),
]


def collect_release_flags_by_vn(dump_folder: Path, schema: dict) -> dict[str, list[dict]]:
    releases_by_id = {
        release["id"]: release
        for release in read_table_rows(dump_folder, "releases", ["id", "has_ero", "minage"], schema)
    }
    releases_by_vn: dict[str, list[dict]] = defaultdict(list)
    for link in read_table_rows(dump_folder, "releases_vn", ["id", "vid"], schema):
        releases_by_vn[link["vid"]].append(releases_by_id[link["id"]])
    return releases_by_vn


def read_vote_counts(dump_folder: Path, schema: dict) -> dict[str, int]:
    return {
        vn["id"]: int(vn["c_votecount"])
        for vn in read_table_rows(dump_folder, "vn", ["id", "c_votecount"], schema)
    }


def print_rule_counts(releases_by_vn: dict[str, list[dict]], vote_counts: dict[str, int]) -> None:
    total_vn_count = len(vote_counts)
    print(f"Toplam VN: {total_vn_count}  (sürümü hiç olmayan: {total_vn_count - len(releases_by_vn)})\n")
    print(f"{'Ölçüt':36} {'HERHANGİ sürüm':>15} {'TÜM sürümler':>13} {'TÜM + ≥' + str(POPULAR_VOTE_COUNT) + ' oy':>15}")
    for name, criterion in CRITERIA:
        any_count = all_count = popular_all_count = 0
        for vn_id, releases in releases_by_vn.items():
            flags = [criterion(release) for release in releases]
            any_count += any(flags)
            if all(flags):
                all_count += 1
                popular_all_count += vote_counts.get(vn_id, 0) >= POPULAR_VOTE_COUNT
        print(f"{name:36} {any_count:>15} {all_count:>13} {popular_all_count:>15}")


def main() -> None:
    if len(sys.argv) < 2:
        sys.exit("Kullanım: python scripts/count_adult_rules.py <açılmış döküm klasörü>")
    dump_folder = Path(sys.argv[1])
    schema = read_column_names_by_table(dump_folder)
    print_rule_counts(collect_release_flags_by_vn(dump_folder, schema), read_vote_counts(dump_folder, schema))


if __name__ == "__main__":
    main()
