from datetime import date, datetime
from typing import Optional, List
from pydantic import BaseModel, Field
from pydantic import model_validator
from app.models.enums import (
    TaskPriority,
    TaskStatus,
)


class TaskCreate(BaseModel):

    title: str = Field(..., min_length=1, max_length=100)

    description: Optional[str] = None

    start_date: date

    end_date: date

    assignee: Optional[str] = None

    priority: Optional[TaskPriority] = None

    color: Optional[str] = None

    group_id: Optional[str] = None

    labels: Optional[List[str]] = None

    dependencies: Optional[List[str]] = None

    is_milestone: Optional[bool] = None

    @model_validator(mode="after")
    def validate_dates(self):

        if self.end_date < self.start_date:
            raise ValueError(
                "End date cannot be before start date."
            )

        return self


class TaskUpdate(BaseModel):

    title: Optional[str] = None
    description: Optional[str] = None
    assignee: Optional[str] = None

    start_date: Optional[date] = None
    end_date: Optional[date] = None

    status: Optional[TaskStatus] = None
    priority: Optional[TaskPriority] = None

    progress: Optional[int] = Field(
        None,
        ge=0,
        le=100
    )

    color: Optional[str] = None

    group_id: Optional[str] = None

    labels: Optional[List[str]] = None

    dependencies: Optional[List[str]] = None

    is_milestone: Optional[bool] = None

    @model_validator(mode="after")
    def validate_dates(self):

        if (
            self.start_date is not None
            and self.end_date is not None
            and self.end_date < self.start_date
        ):
            raise ValueError(
                "End date cannot be before start date."
            )

        return self


class TaskResponse(BaseModel):
    id: str

    title: str
    description: Optional[str]
    assignee: str = "Unassigned"

    start_date: date
    end_date: date

    status: str
    priority: str
    progress: int
    color: str

    group_id: Optional[str]

    labels: List[str]

    dependencies: List[str]

    is_milestone: bool

    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}