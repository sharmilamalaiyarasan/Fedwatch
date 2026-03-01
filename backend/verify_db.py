import sqlite3
import os

db_path = "c:/Users/HP/AMD slingshot/fedwatch/backend/fedwatch.db"

def verify_db():
    if not os.path.exists(db_path):
        print(f"Error: {db_path} does not exist.")
        return

    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()

    tables = ["users", "district_risk", "alerts"]
    for table in tables:
        cursor.execute(f"SELECT name FROM sqlite_master WHERE type='table' AND name='{table}';")
        if cursor.fetchone():
            print(f"Table '{table}' exists.")
        else:
            print(f"Table '{table}' MISSING.")

    conn.close()

if __name__ == "__main__":
    verify_db()
