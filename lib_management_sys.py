class Book:
    def __init__(self, book_id, title, author):
        self.book_id = book_id
        self.title = title
        self.author = author
        self.available = True

    # Displaying each book details
    def display_details(self):
        status = "Available" if self.available else "Issued"
        print(f"\n Book ID : {self.book_id}")
        print(f"Title   : {self.title}")
        print(f"Author  : {self.author}")
        print(f" Status  : {status}")

    # Check if the book is available
    def check_availability(self):
        return self.available

    # Issue the book
    def issue_book(self):
        if self.available:
            self.available = False
            print(f'"{self.title}" has been issued successfully.')
        else:
            print(f'"{self.title}" is already issued.')

    # Return the book
    def return_book(self):
        if not self.available:
            self.available = True
            print(f'"{self.title}" has been returned successfully.')
        else:
            print(f'"{self.title}" is already available in the library.')


# Function to display all books
def display_all_books(book_list):
    print("\n Library Books ")
    for book in book_list:
        book.display_details()


# Function to search a book by ID
def find_book(book_list, book_id):
    for book in book_list:
        if book.book_id == book_id:
            return book
    return None


# Creating multiple book objects
book1 = Book(101, "Harry Potter", "J.K Rowling")
book2 = Book(102, "Stay Cool", "Hardik Gupta")
book3 = Book(103, "Awesome", "chris M Thomas")

books = [book1, book2, book3]


\