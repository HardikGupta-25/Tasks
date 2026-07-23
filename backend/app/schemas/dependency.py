from pydantic import BaseModel


class DependencyCreate(BaseModel):
    depends_on: str