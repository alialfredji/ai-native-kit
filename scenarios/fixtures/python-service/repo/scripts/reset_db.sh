#!/usr/bin/env bash
# Dev helper: wipes the local database.
rm -f data/*.db
sqlite3 data/orders.db "DROP TABLE IF EXISTS purchases;"
