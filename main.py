from fastapi import FastAPI
from pydantic import BaseModel

from library import (
    get_all_books,
    add_book,
    issue_book,
    return_book,
    check_availability,
)

app = FastAPI(title="Library Management System")


class BookRequest(BaseModel):
    title: str
    author: str


@app.get("/")
def home():
    return {"message": "Welcome to the Library Management System"}


@app.get("/books")
def display_books():
    return get_all_books()


@app.get("/books/{book_id}")
def availability(book_id: int):
    return check_availability(book_id)


@app.post("/books")
def create_book(book: BookRequest):
    return add_book( book.title, book.author)


@app.put("/books/{book_id}/issue")
def issue(book_id: int):
    return issue_book(book_id)


@app.put("/books/{book_id}/return")
def return_book_api(book_id: int):
    return return_book(book_id)