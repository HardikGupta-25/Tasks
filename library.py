from models import Book

# Default books
books = [
    Book(101, "Harry Potter", "J.K Rowling"),
    Book(102, "Stay Cool", "Hardik Gupta"),
    Book(103, "Awesome", "Chris M Thomas"),
]


def get_all_books():
    return [book.to_dict() for book in books]

def generate_book_id():
    if not books:
        return 101
    
    return max(book.book_id for book in books) + 1


def find_book(book_id):
    for book in books:
        if book.book_id == book_id:
            return book
    return None


def add_book(title, author):
    for book in books:
        if (
            book.title.lower() == title.lower()
            and book.author.lower() == author.lower()
        ):
            book.copies += 1
            return {
                "message": "Book already exists. Increased copies.",
                "book_id": book.book_id,
                "copies": book.copies
            }

    book_id = generate_book_id()

    new_book = Book(book_id, title, author)
    books.append(new_book)

    return {
        "message": "Book added successfully.",
        "book_id": book_id
    }


def issue_book(book_id):
    book = find_book(book_id)

    if not book:
        return {"message": "Book not found."}

    if book.issue_book():
        return {"message": "Book issued successfully."}

    return {"message": "No copies available."}


def return_book(book_id):
    book = find_book(book_id)

    if not book:
        return {"message": "Book not found."}

    book.return_book()
    return {"message": "Book returned successfully."}


def check_availability(book_id):
    book = find_book(book_id)

    if not book:
        return {"message": "Book not found."}

    return {
        "book_id": book.book_id,
        "title": book.title,
        "available": book.check_availability(),
        "copies": book.copies,
    }

def delete_book(book_id):
    book = find_book(book_id)

    if not book:
        return {"message": "Book not found."}

    books.remove(book)

    return {
        "message": "Book deleted successfully.",
        "book_id": book_id,
        "title": book.title,
    }