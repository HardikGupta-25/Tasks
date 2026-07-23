import json
from pathlib import Path
from typing import Any
import re


BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"


def read_json(filename: str) -> list[Any]:
    file_path = DATA_DIR / filename

    if not file_path.exists():
        return []

    with open(file_path, "r", encoding="utf-8") as file:
        return json.load(file)


def write_json(filename: str, data: list[Any]) -> None:
    file_path = DATA_DIR / filename

    with open(file_path, "w", encoding="utf-8") as file:
        json.dump(data, file, indent=4, ensure_ascii=False)



def generate_id(prefix: str, data: list) -> str:
    """
    Generates IDs like:
    TASK001
    TASK002
    TASK003
    """

    if not data:
        return f"{prefix}001"

    highest = 0

    for item in data:

        item_id = item.get("id", "")

        match = re.search(rf"{prefix}(\d+)", item_id)

        if match:
            highest = max(highest, int(match.group(1)))

    return f"{prefix}{highest + 1:03}"