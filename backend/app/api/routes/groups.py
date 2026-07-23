from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.schemas.group import GroupCreate, GroupUpdate, GroupResponse
from app.services.group_service import GroupService
from app.database import get_db

router = APIRouter(prefix="/groups", tags=["Groups"])


@router.get("/", response_model=List[GroupResponse])
def get_all_groups(db: Session = Depends(get_db)):
    return GroupService.get_all_groups(db)


@router.post("/", response_model=GroupResponse, status_code=201)
def create_group(group: GroupCreate, db: Session = Depends(get_db)):
    return GroupService.create_group(db, group)


@router.patch("/{group_id}", response_model=GroupResponse)
def update_group(group_id: str, group: GroupUpdate, db: Session = Depends(get_db)):
    updated = GroupService.update_group(db, group_id, group)

    if updated is None:
        raise HTTPException(status_code=404, detail="Group not found")

    return updated


@router.delete("/{group_id}")
def delete_group(group_id: str, db: Session = Depends(get_db)):
    deleted = GroupService.delete_group(db, group_id)

    if not deleted:
        raise HTTPException(status_code=404, detail="Group not found")

    return {"message": "Group deleted successfully"}
