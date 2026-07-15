# 📚 Library Management System

A simple REST API-based Library Management System built using **Python** and **FastAPI**. The application allows users to manage books in a library by adding books, viewing available books, issuing books, returning books, and checking book availability.

---

## 🚀 Features

- View all books
- Add a new book
- Automatically generate unique Book IDs
- Prevent duplicate books by increasing the copy count
- Issue a book
- Return a book
- Check book availability
- RESTful API using FastAPI

---

## 🛠️ Technologies Used

- Python 3.x
- FastAPI
- Uvicorn
- Pydantic

---

## 📂 Project Structure

```
library_management_system/
│
├── main.py          # FastAPI application and API endpoints
├── library.py       # Business logic for library operations
├── models.py        # Book model/class
├── README.md
```

---

## 📥 Installation

### 1. Clone the repository

```bash
git clone <repository-url>
```

### 2. Navigate to the project

```bash
cd library_management_system
```

### 3. Create a virtual environment (Optional)

Windows

```bash
python -m venv venv
venv\Scripts\activate
```

Linux/macOS

```bash
python3 -m venv venv
source venv/bin/activate
```

### 4. Install dependencies

```bash
pip install fastapi uvicorn
```

---

## ▶️ Running the Project

Start the FastAPI server using:

```bash
uvicorn main:app --reload
```

The server will start at:

```
http://127.0.0.1:8000
```

---

## 📖 API Documentation

FastAPI automatically generates API documentation.

Swagger UI:

```
http://127.0.0.1:8000/docs
```

ReDoc:

```
http://127.0.0.1:8000/redoc
```

---

## 📌 API Endpoints

### Home

| Method | Endpoint | Description     |
| ------ | -------- | --------------- |
| GET    | `/`      | Welcome message |

---

### Display All Books

| Method | Endpoint |
| ------ | -------- |
| GET    | `/books` |

Example Response

```json
[
  {
    "book_id": 101,
    "title": "Harry Potter",
    "author": "J.K Rowling",
    "copies": 2,
    "available": true
  }
]
```

---

### Add Book

| Method | Endpoint |
| ------ | -------- |
| POST   | `/books` |

Request Body

```json
{
  "title": "Python Programming",
  "author": "John Doe"
}
```

Example Response

```json
{
  "message": "Book added successfully.",
  "book_id": 104
}
```

If the book already exists, the number of copies is increased instead of creating a duplicate entry.

---

### Check Book Availability

| Method | Endpoint           |
| ------ | ------------------ |
| GET    | `/books/{book_id}` |

Example

```
GET /books/101
```

---

### Issue a Book

| Method | Endpoint                 |
| ------ | ------------------------ |
| PUT    | `/books/{book_id}/issue` |

Example Response

```json
{
  "message": "Book issued successfully."
}
```

---

### Return a Book

| Method | Endpoint                  |
| ------ | ------------------------- |
| PUT    | `/books/{book_id}/return` |

Example Response

```json
{
  "message": "Book returned successfully."
}
```

---

## 📚 Default Books

The application starts with the following books:

| Book ID | Title        | Author         |
| ------- | ------------ | -------------- |
| 101     | Harry Potter | J.K Rowling    |
| 102     | Stay Cool    | Hardik Gupta   |
| 103     | Awesome      | Chris M Thomas |

---

## 🔄 Project Workflow

```
Client (Postman / Browser)

        │
        ▼

FastAPI Endpoints (main.py)

        │
        ▼

Business Logic (library.py)

        │
        ▼

Book Model (models.py)

        │
        ▼

JSON Response
```

---

## 📌 Future Improvements

- Store books in a database (MySQL/MongoDB)
- User authentication
- Borrower management
- Due date tracking
- Fine calculation
- Book search by title or author
- Delete and update book details

---

## 👨‍💻 Author

**Hardik Gupta**

Built as a learning project using Python and FastAPI.
