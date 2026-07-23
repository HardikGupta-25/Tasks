from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.schemas.task import (
    TaskCreate,
    TaskUpdate,
    TaskResponse,
)
from app.services.task_service import TaskService

from app.schemas.timeline import (
    MoveTask,
    ResizeTask,
    ProgressUpdate,
)

from app.schemas.dependency import DependencyCreate
from app.database import get_db


router = APIRouter(
    prefix="/tasks",
    tags=["Tasks"]
)


@router.get("/", response_model=List[TaskResponse])
def get_all_tasks(db: Session = Depends(get_db)):
    return TaskService.get_all_tasks(db)


@router.get("/{task_id}", response_model=TaskResponse)
def get_task(task_id: str, db: Session = Depends(get_db)):

    task = TaskService.get_task(db, task_id)

    if task is None:
        raise HTTPException(
            status_code=404,
            detail="Task not found"
        )

    return task


@router.post(
    "/",
    response_model=TaskResponse,
    status_code=201
)
def create_task(task: TaskCreate, db: Session = Depends(get_db)):
    try:
        return TaskService.create_task(db, task)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error


@router.patch("/{task_id}", response_model=TaskResponse)
def update_task(task_id: str, task: TaskUpdate, db: Session = Depends(get_db)):

    try:
        updated = TaskService.update_task(db, task_id, task)
    except ValueError as error:
        raise HTTPException(status_code=409, detail=str(error)) from error

    if updated is None:
        raise HTTPException(
            status_code=404,
            detail="Task not found"
        )

    return updated


@router.delete("/{task_id}")
def delete_task(task_id: str, db: Session = Depends(get_db)):

    deleted = TaskService.delete_task(db, task_id)

    if not deleted:
        raise HTTPException(
            status_code=404,
            detail="Task not found"
        )

    return {
        "message": "Task deleted successfully"
    }

@router.patch("/{task_id}/move", response_model=TaskResponse)
def move_task(task_id: str, move: MoveTask, db: Session = Depends(get_db)):

    task = TaskService.move_task(db, task_id, move)

    if task is None:
        raise HTTPException(404, "Task not found")

    return task

@router.patch("/{task_id}/resize", response_model=TaskResponse)
def resize_task(task_id: str, resize: ResizeTask, db: Session = Depends(get_db)):

    try:
        task = TaskService.resize_task(db, task_id, resize)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error

    if task is None:
        raise HTTPException(404, "Task not found")

    return task

@router.patch("/{task_id}/progress", response_model=TaskResponse)
def update_progress(task_id: str, progress: ProgressUpdate, db: Session = Depends(get_db)):

    try:
        task = TaskService.update_progress(db, task_id, progress)
    except ValueError as error:
        raise HTTPException(status_code=409, detail=str(error)) from error

    if task is None:
        raise HTTPException(404, "Task not found")

    return task

@router.post("/{task_id}/dependency", response_model=TaskResponse)
def add_dependency(task_id: str, dependency: DependencyCreate, db: Session = Depends(get_db)):

    try:
        task = TaskService.add_dependency(db, task_id, dependency)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error

    if task is None:
        raise HTTPException(404, "Task not found")

    return task

@router.delete("/{task_id}/dependency/{dependency_id}",
               response_model=TaskResponse)
def remove_dependency(task_id: str, dependency_id: str, db: Session = Depends(get_db)):

    task = TaskService.remove_dependency(db, task_id, dependency_id)

    if task is None:
        raise HTTPException(404, "Task not found")

    return task