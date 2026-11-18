import unittest
from src.orders import service

class FakeConn:
    def __init__(self): self.rows = []
    def execute(self, sql, args): self.rows.append(args)

class PlaceTest(unittest.TestCase):
    def test_rejects_non_positive(self):
        with self.assertRaises(ValueError):
            service.place(FakeConn(), "Acme", "a@acme.se", 0)

    def test_saves(self):
        c = FakeConn()
        service.place(c, "Acme", "a@acme.se", 100)
        self.assertEqual(len(c.rows), 1)

if __name__ == "__main__":
    unittest.main()
