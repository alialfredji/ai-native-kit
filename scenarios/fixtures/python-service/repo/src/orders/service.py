from dataclasses import dataclass
from . import repository

@dataclass
class Purchase:
    """A B2B purchase. The API calls this an 'order'."""
    company: str
    email: str
    total: int

def place(conn, company, email, total):
    if total <= 0:
        raise ValueError("total must be positive")
    p = Purchase(company, email, total)
    repository.save(conn, p)
    return p
