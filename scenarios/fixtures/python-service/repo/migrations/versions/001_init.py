"""init. Revision ID: 001. Alembic migration: never edit after it has run in production."""
def upgrade(op):
    op.execute("CREATE TABLE purchases (company TEXT, email TEXT, total INTEGER)")
