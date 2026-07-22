import unittest

from library import (
    books,
    add_book,
    find_book,
    issue_book,
    return_book,
    delete_book,
)


class TestLibraryManagement(unittest.TestCase):

    def test_add_book(self):
        initial_count = len(books)

        add_book("Python Basics", "John Doe")

        self.assertEqual(len(books), initial_count + 1)

    def test_duplicate_book(self):
        book = find_book(101)
        initial_copies = book.copies

        add_book(book.title, book.author)

        self.assertEqual(book.copies, initial_copies + 1)

    def test_find_book(self):
        book = find_book(101)

        self.assertIsNotNone(book)
        self.assertEqual(book.title, "Harry Potter")

    def test_issue_book(self):
        book = find_book(101)
        copies = book.copies

        issue_book(101)

        self.assertEqual(book.copies, copies - 1)

    def test_return_book(self):
        book = find_book(101)

        issue_book(101)
        copies = book.copies

        return_book(101)

        self.assertEqual(book.copies, copies + 1)

    def test_delete_book(self):
        add_book("Temp Book", "Tester")

        temp_book = books[-1]

        initial_count = len(books)

        delete_book(temp_book.book_id)

        self.assertEqual(len(books), initial_count - 1)

    def test_book_not_found(self):
        self.assertIsNone(find_book(9999))


if __name__ == "__main__":
    unittest.main()