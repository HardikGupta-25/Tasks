from datetime import date

from pydantic import BaseModel, Field, model_validator


class MoveTask(BaseModel):
    start_date: date
    end_date: date

    @model_validator(mode="after")
    def validate_dates(self):
        if self.end_date < self.start_date:
            raise ValueError("End date cannot be before start date.")
        return self


class ResizeTask(BaseModel):
    end_date: date


class ProgressUpdate(BaseModel):
    progress: int = Field(..., ge=0, le=100)