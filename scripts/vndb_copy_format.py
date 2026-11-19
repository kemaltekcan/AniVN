"""VNDB dökümünün PostgreSQL COPY biçimindeki tablo dosyalarını okur.

Her tablo ayrı bir dosyadır (örn. db/vn). Satırlar TAB ile bölünür, boş değer `\\N`,
özel karakterler `\\t`, `\\n`, `\\\\` gibi kaçış dizileriyle yazılır.
Sütun adları, dökümle gelen `schema_plain.sql` dosyasından okunur; böylece
sütun sırası değişse bile betik doğru çalışır.
"""

import re
from collections.abc import Iterator
from pathlib import Path

NULL_MARKER = "\\N"
SCHEMA_FILE_NAME = "schema_plain.sql"
NON_COLUMN_KEYWORDS = {"PRIMARY", "UNIQUE", "CHECK", "FOREIGN", "CONSTRAINT"}
ESCAPE_CHARACTERS = {"t": "\t", "n": "\n", "r": "\r", "b": "\b", "f": "\f", "v": "\v"}


def read_column_names_by_table(dump_folder: Path) -> dict[str, list[str]]:
    schema_path = dump_folder / SCHEMA_FILE_NAME
    if not schema_path.exists():
        raise FileNotFoundError(f"{SCHEMA_FILE_NAME} bulunamadı: {schema_path}")

    schema_text = schema_path.read_text(encoding="utf-8")
    column_names_by_table: dict[str, list[str]] = {}
    for table_name, table_body in re.findall(r"CREATE TABLE (\w+) \((.*?)\n\);", schema_text, re.DOTALL):
        column_names_by_table[table_name] = _column_names_in(table_body)
    return column_names_by_table


def _column_names_in(table_body: str) -> list[str]:
    column_names = []
    for line in table_body.splitlines():
        words = line.strip().split()
        if words and words[0].upper() not in NON_COLUMN_KEYWORDS:
            column_names.append(words[0])
    return column_names


def decode_value(raw_value: str) -> str | None:
    if raw_value == NULL_MARKER:
        return None
    return re.sub(r"\\(.)", lambda match: ESCAPE_CHARACTERS.get(match.group(1), match.group(1)), raw_value)


def read_table_rows(
    dump_folder: Path,
    table_name: str,
    wanted_columns: list[str],
    column_names_by_table: dict[str, list[str]],
) -> Iterator[dict[str, str | None]]:
    """Tablonun her satırını, sadece istenen sütunlarla birlikte sözlük olarak verir."""
    all_columns = column_names_by_table[table_name]
    wanted_positions = [(name, all_columns.index(name)) for name in wanted_columns]
    # newline="\n": satırlar sadece gerçek satır sonunda bölünsün (içerideki \r kaçışlı gelir).
    with open(dump_folder / "db" / table_name, encoding="utf-8", newline="\n") as table_file:
        for line in table_file:
            fields = line.rstrip("\n").split("\t")
            yield {name: decode_value(fields[position]) for name, position in wanted_positions}
