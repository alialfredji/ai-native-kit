import sqlite3

def connect(path="data/orders.db"):
    return sqlite3.connect(path)

def save(conn, purchase):
    conn.execute("INSERT INTO purchases(company, email, total) VALUES (?, ?, ?)", (purchase.company, purchase.email, purchase.total))
