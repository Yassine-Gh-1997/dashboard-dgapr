from typing import Generic, TypeVar, List
from pydantic import BaseModel
from pydantic.generics import GenericModel

T = TypeVar("T")

class Pagination(BaseModel):
    skip: int
    limit: int
    total_count: int

class PaginatedResponse(GenericModel, Generic[T]):
    data: List[T]
    pagination: Pagination
