# Library Management System

A simple **Library Management System** built with **Python** and **FastAPI**. I created this project to practice Object-Oriented Programming (OOP) concepts and learn how to build REST APIs using FastAPI.

The system allows users to add, view, issue, return, and delete books. It also keeps track of the number of available copies of each book.

---

# Features

- View all books
- Add new books
- Automatically generate Book IDs
- Increase the copy count when the same book is added again
- Check book availability
- Issue and return books
- Delete books
- Test APIs using Swagger UI

---

# Technologies Used

- Python
- FastAPI
- Uvicorn
- Pydantic

---

# Project Structure

```text
library_management_system/
│
├── main.py          # FastAPI application
├── routes.py        # API endpoints
├── library.py       # Library business logic
├── models.py        # Book class
└── README.md
```

---

# How to Run

Install the required packages:

```bash
py -m pip install fastapi uvicorn
```

Start the server:

```bash
py -m uvicorn main:app --reload
```

Once the server is running, open Swagger UI:

```text
http://127.0.0.1:8000/docs
```

You can test all the APIs directly from there.

---

# API Endpoints

| Method | Endpoint                  | Description             |
| ------ | ------------------------- | ----------------------- |
| GET    | `/`                       | Welcome message         |
| GET    | `/books`                  | View all books          |
| GET    | `/books/{book_id}`        | Check book availability |
| POST   | `/books`                  | Add a new book          |
| PUT    | `/books/{book_id}/issue`  | Issue a book            |
| PUT    | `/books/{book_id}/return` | Return a book           |
| DELETE | `/books/{book_id}`        | Delete a book           |

---

# Default Books

The application starts with three books:

- **Harry Potter** by J.K Rowling
- **Stay Cool** by Hardik Gupta
- **Awesome** by Chris M Thomas

Each book starts with one copy. If the same book is added again, its copy count is increased instead of creating a duplicate entry.

---

# Author

**Hardik Gupta**

Built as a learning project to practice **Python, OOP, FastAPI, and REST API development**.
