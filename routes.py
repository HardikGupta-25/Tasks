from fastapi import APIRouter
from pydantic import BaseModel

from library import (
    get_all_books,
    add_book,
    issue_book,
    return_book,
    check_availability,
    delete_book,
)

router = APIRouter()


class BookRequest(BaseModel):
    title: str
    author: str
    


@router.get("/")
def home():
    return {"message": "Welcome to the Library Management System"}


@router.get("/books")
def display_books():
    return get_all_books()


@router.get("/books/{book_id}")
def availability(book_id: int):
    return check_availability(book_id)


@router.post("/books")
def create_book(book: BookRequest):
    return add_book(book.title, book.author)


@router.put("/books/{book_id}/issue")
def issue(book_id: int):
    return issue_book(book_id)


@router.put("/books/{book_id}/return")
def return_book_api(book_id: int):
    return return_book(book_id)

@router.delete("/books/{book_id}")
def delete(book_id: int):
    return delete_book(book_id)