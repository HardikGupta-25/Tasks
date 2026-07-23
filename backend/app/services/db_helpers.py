import re

from sqlalchemy import select
from sqlalchemy.orm import Session


def next_id(db: Session, model, prefix: str) -> str:
    ids = db.scalars(select(model.id)).all()
    highest = max(
        (int(match.group(1)) for item_id in ids if (match := re.fullmatch(rf"{prefix}(\d+)", item_id))),
        default=0,
    )
    return f"{prefix}{highest + 1:03}"