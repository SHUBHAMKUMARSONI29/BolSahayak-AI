import sqlite3
import os
from datetime import datetime

DB_PATH = os.environ.get("DATABASE_PATH", os.path.join(os.path.dirname(__file__), "bolsahayak.db"))

def get_db_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db_connection()
    cursor = conn.cursor()

    # Create products table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE COLLATE NOCASE,
        category TEXT NOT NULL DEFAULT 'General',
        stock REAL NOT NULL DEFAULT 0,
        unit TEXT NOT NULL DEFAULT 'kg',
        price REAL NOT NULL DEFAULT 0,
        cost_price REAL DEFAULT 0,
        low_stock_threshold REAL DEFAULT 5,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
    """)

    # Create sales table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS sales (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        product_name TEXT NOT NULL,
        product_id INTEGER,
        quantity REAL NOT NULL,
        unit TEXT NOT NULL DEFAULT 'kg',
        amount REAL NOT NULL,
        source TEXT DEFAULT 'voice',
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (product_id) REFERENCES products (id)
    )
    """)

    # Create expenses table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS expenses (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        category TEXT NOT NULL,
        amount REAL NOT NULL,
        description TEXT,
        source TEXT DEFAULT 'voice',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
    """)

    conn.commit()

    # Seed initial products if table is empty
    cursor.execute("SELECT COUNT(*) FROM products")
    count = cursor.fetchone()[0]
    if count == 0:
        seed_products = [
            ("Chawal", "Grains & Cereals", 50.0, "kg", 170.0, 140.0, 10.0),
            ("Atta", "Flour & Staples", 40.0, "kg", 45.0, 36.0, 10.0),
            ("Toor Dal", "Pulses & Lentils", 30.0, "kg", 160.0, 130.0, 8.0),
            ("Sugar", "Sugar & Sweeteners", 35.0, "kg", 44.0, 38.0, 10.0),
            ("Mustard Oil", "Edible Oils", 25.0, "L", 155.0, 130.0, 5.0),
            ("Parle-G Biscuit", "Snacks & Biscuits", 60.0, "packet", 10.0, 8.0, 15.0),
            ("Maggi 2-Min Noodles", "Instant Foods", 45.0, "packet", 14.0, 11.5, 10.0),
            ("Tata Salt", "Spices & Salt", 30.0, "kg", 28.0, 22.0, 5.0),
            ("Amul Milk", "Dairy", 20.0, "L", 60.0, 52.0, 5.0),
            ("Taj Mahal Tea", "Beverages", 15.0, "kg", 340.0, 280.0, 3.0),
            ("Surf Excel Detergent", "Cleaning & Hygiene", 25.0, "kg", 140.0, 115.0, 5.0),
            ("Lifebuoy Soap", "Personal Care", 40.0, "piece", 35.0, 28.0, 10.0),
        ]
        cursor.executemany("""
            INSERT INTO products (name, category, stock, unit, price, cost_price, low_stock_threshold)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, seed_products)
        conn.commit()

    conn.close()

if __name__ == "__main__":
    init_db()
    print("Database initialized successfully at:", DB_PATH)
