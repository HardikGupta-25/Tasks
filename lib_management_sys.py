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


# Menu-driven sttyle program
while True:
    print("\n Library Management System ")
    print("1. Display All Books")
    print("2. Check Book Availability")
    print("3. Issue Book")
    print("4. Return Book")
    print("5. Exit")

    choice = input("Enter your choice: ")

    if choice == "1":
        display_all_books(books)

    elif choice == "2":
        book_id = int(input("Enter Book ID: "))
        book = find_book(books, book_id)

        if book:
            if book.check_availability():
                print(f'"{book.title}" is available.')
            else:
                print(f'"{book.title}" is currently issued.')
        else:
            print("Book not found.")

    elif choice == "3":
        book_id = int(input("Enter Book ID to issue: "))
        book = find_book(books, book_id)

        if book:
            book.issue_book()
        else:
            print("Book not found.")

    elif choice == "4":
        book_id = int(input("Enter Book ID to return: "))
        book = find_book(books, book_id)

        if book:
            book.return_book()
        else:
            print("Book not found.")

    elif choice == "5":
        print("Thank you...Please visit again.")
        break

    else:
        print("Invalid choice. Please try again.")