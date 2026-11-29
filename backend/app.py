import os
import sqlite3
from datetime import datetime, timedelta
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from dotenv import load_dotenv

from database import init_db, get_db_connection
from nlp_parser import process_voice_input

load_dotenv()

# Determine paths for optional static serving
FRONTEND_DIST = os.environ.get(
    "FRONTEND_DIST",
    os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "frontend", "dist"))
)

app = Flask(__name__, static_folder=FRONTEND_DIST if os.path.exists(FRONTEND_DIST) else None)
CORS(app)

# Initialize database on startup
init_db()

@app.route("/api/health", methods=["GET"])
def health_check():
    return jsonify({
        "status": "healthy",
        "app": "BolSahayak AI",
        "version": "1.0.0",
        "timestamp": datetime.utcnow().isoformat()
    }), 200

@app.route("/api/dashboard", methods=["GET"])
def get_dashboard():
    conn = get_db_connection()
    cursor = conn.cursor()

    today_str = datetime.now().strftime("%Y-%m-%d")

    # 1. Today's Total Sales & Transactions
    cursor.execute("""
        SELECT COALESCE(SUM(amount), 0) as total_sales,
               COUNT(id) as transaction_count
        FROM sales
        WHERE date(created_at) = date(?)
    """, (today_str,))
    sales_row = cursor.fetchone()
    today_sales = float(sales_row["total_sales"])
    today_sales_count = int(sales_row["transaction_count"])

    # 2. Today's Expenses
    cursor.execute("""
        SELECT COALESCE(SUM(amount), 0) as total_expenses,
               COUNT(id) as expense_count
        FROM expenses
        WHERE date(created_at) = date(?)
    """, (today_str,))
    expense_row = cursor.fetchone()
    today_expenses = float(expense_row["total_expenses"])
    today_expense_count = int(expense_row["expense_count"])

    total_transactions = today_sales_count + today_expense_count

    # 3. Estimated Profit calculation
    # Calculate COGS (Cost of goods sold) from sales linked to products
    cursor.execute("""
        SELECT s.quantity, COALESCE(p.cost_price, p.price * 0.8) as cost
        FROM sales s
        LEFT JOIN products p ON s.product_id = p.id
        WHERE date(s.created_at) = date(?)
    """, (today_str,))
    sales_items = cursor.fetchall()
    cogs = sum(row["quantity"] * row["cost"] for row in sales_items)
    
    # If no cogs tracked, estimate 20% gross margin standard for kirana
    if cogs == 0 and today_sales > 0:
        cogs = today_sales * 0.80

    gross_profit = today_sales - cogs
    estimated_profit = max(0.0, gross_profit - today_expenses) if today_sales > 0 else -today_expenses

    # 4. Recent Transactions (last 10 combined sales & expenses)
    cursor.execute("""
        SELECT 'sale' as type, id, product_name as title, quantity, unit, amount, source, created_at
        FROM sales
        ORDER BY created_at DESC
        LIMIT 6
    """)
    recent_sales = [dict(row) for row in cursor.fetchall()]

    cursor.execute("""
        SELECT 'expense' as type, id, category as title, 1 as quantity, 'unit' as unit, amount, source, created_at
        FROM expenses
        ORDER BY created_at DESC
        LIMIT 6
    """)
    recent_expenses = [dict(row) for row in cursor.fetchall()]

    all_recent = sorted(recent_sales + recent_expenses, key=lambda x: x["created_at"], reverse=True)[:8]

    # 5. Weekly Sales Chart (Past 7 days)
    chart_data = []
    for i in range(6, -1, -1):
        day_date = (datetime.now() - timedelta(days=i)).strftime("%Y-%m-%d")
        day_label = (datetime.now() - timedelta(days=i)).strftime("%a")

        cursor.execute("SELECT COALESCE(SUM(amount), 0) FROM sales WHERE date(created_at) = date(?)", (day_date,))
        d_sales = float(cursor.fetchone()[0])

        cursor.execute("SELECT COALESCE(SUM(amount), 0) FROM expenses WHERE date(created_at) = date(?)", (day_date,))
        d_expenses = float(cursor.fetchone()[0])

        chart_data.append({
            "day": day_label,
            "date": day_date,
            "sales": d_sales,
            "expenses": d_expenses,
            "profit": max(0.0, d_sales * 0.2 - d_expenses)
        })

    # 6. Low stock alerts
    cursor.execute("""
        SELECT id, name, category, stock, unit, price, low_stock_threshold
        FROM products
        WHERE stock <= low_stock_threshold
        ORDER BY stock ASC
        LIMIT 5
    """)
    low_stock_items = [dict(row) for row in cursor.fetchall()]

    # 7. Total products count
    cursor.execute("SELECT COUNT(*) FROM products")
    total_products = cursor.fetchone()[0]

    conn.close()

    return jsonify({
        "success": True,
        "metrics": {
            "today_sales": today_sales,
            "total_transactions": total_transactions,
            "today_expenses": today_expenses,
            "estimated_profit": round(estimated_profit, 2),
            "today_sales_count": today_sales_count,
            "today_expense_count": today_expense_count,
            "total_products": total_products
        },
        "recent_transactions": all_recent,
        "weekly_chart": chart_data,
        "low_stock_alerts": low_stock_items
    }), 200

@app.route("/api/sales", methods=["GET"])
def get_sales():
    query = request.args.get("query", "").strip().lower()
    conn = get_db_connection()
    cursor = conn.cursor()

    if query:
        cursor.execute("""
            SELECT id, product_name, product_id, quantity, unit, amount, source, notes, created_at
            FROM sales
            WHERE LOWER(product_name) LIKE ? OR LOWER(source) LIKE ?
            ORDER BY created_at DESC
        """, (f"%{query}%", f"%{query}%"))
    else:
        cursor.execute("""
            SELECT id, product_name, product_id, quantity, unit, amount, source, notes, created_at
            FROM sales
            ORDER BY created_at DESC
        """)

    sales = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return jsonify({"success": True, "sales": sales}), 200

@app.route("/api/sales", methods=["POST"])
def create_sale():
    data = request.get_json() or {}
    product_name = data.get("product_name", "").strip()
    try:
        quantity = float(data.get("quantity", 1))
        amount = float(data.get("amount", 0))
    except (ValueError, TypeError):
        return jsonify({"success": False, "error": "Invalid quantity or amount"}), 400

    if not product_name:
        return jsonify({"success": False, "error": "Product name is required"}), 400
    if quantity <= 0:
        return jsonify({"success": False, "error": "Quantity must be greater than zero"}), 400
    if amount < 0:
        return jsonify({"success": False, "error": "Amount cannot be negative"}), 400

    unit = data.get("unit", "kg").strip()
    source = data.get("source", "manual").strip()
    notes = data.get("notes", "").strip()

    conn = get_db_connection()
    cursor = conn.cursor()

    # Find matching product in inventory (case-insensitive)
    cursor.execute("SELECT id, name, stock, unit, price, cost_price FROM products WHERE LOWER(name) = LOWER(?)", (product_name,))
    product = cursor.fetchone()

    product_id = None
    remaining_stock = None

    if product:
        product_id = product["id"]
        current_stock = float(product["stock"])

        # Prevent stock from becoming negative
        if current_stock < quantity:
            conn.close()
            return jsonify({
                "success": False,
                "error": f"Insufficient stock for '{product['name']}'. Available: {current_stock} {product['unit']}, Requested: {quantity} {unit}."
            }), 400

        # Automatically reduce stock
        remaining_stock = current_stock - quantity
        cursor.execute("UPDATE products SET stock = ? WHERE id = ?", (remaining_stock, product_id))
    else:
        # If product doesn't exist yet, auto-register in inventory with 0 base stock or current sale
        cursor.execute("""
            INSERT INTO products (name, category, stock, unit, price, cost_price, low_stock_threshold)
            VALUES (?, 'General', 0, ?, ?, ?, 5)
        """, (product_name, unit, amount / quantity if quantity > 0 else amount, (amount / quantity) * 0.8 if quantity > 0 else 0))
        product_id = cursor.lastrowid
        remaining_stock = 0

    # Insert sale record
    cursor.execute("""
        INSERT INTO sales (product_name, product_id, quantity, unit, amount, source, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    """, (product_name, product_id, quantity, unit, amount, source, notes))
    
    sale_id = cursor.lastrowid
    conn.commit()

    # Fetch inserted sale
    cursor.execute("SELECT * FROM sales WHERE id = ?", (sale_id,))
    new_sale = dict(cursor.fetchone())
    conn.close()

    return jsonify({
        "success": True,
        "message": f"Sale of {quantity} {unit} {product_name} recorded successfully.",
        "sale": new_sale,
        "remaining_stock": remaining_stock
    }), 201

@app.route("/api/expenses", methods=["GET"])
def get_expenses():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT id, category, amount, description, source, created_at
        FROM expenses
        ORDER BY created_at DESC
    """)
    expenses = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return jsonify({"success": True, "expenses": expenses}), 200

@app.route("/api/expenses", methods=["POST"])
def create_expense():
    data = request.get_json() or {}
    category = data.get("category", "General Expenses").strip()
    description = data.get("description", "").strip()
    source = data.get("source", "manual").strip()

    try:
        amount = float(data.get("amount", 0))
    except (ValueError, TypeError):
        return jsonify({"success": False, "error": "Invalid amount"}), 400

    if amount <= 0:
        return jsonify({"success": False, "error": "Expense amount must be greater than zero"}), 400

    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO expenses (category, amount, description, source)
        VALUES (?, ?, ?, ?)
    """, (category, amount, description, source))
    expense_id = cursor.lastrowid
    conn.commit()

    cursor.execute("SELECT * FROM expenses WHERE id = ?", (expense_id,))
    new_expense = dict(cursor.fetchone())
    conn.close()

    return jsonify({
        "success": True,
        "message": f"Expense of ₹{amount} recorded under {category}.",
        "expense": new_expense
    }), 201

@app.route("/api/inventory", methods=["GET"])
def get_inventory():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT id, name, category, stock, unit, price, cost_price, low_stock_threshold,
               CASE WHEN stock <= low_stock_threshold THEN 1 ELSE 0 END as is_low_stock,
               created_at
        FROM products
        ORDER BY is_low_stock DESC, name ASC
    """)
    products = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return jsonify({"success": True, "products": products}), 200

@app.route("/api/inventory", methods=["POST"])
def add_or_update_product():
    data = request.get_json() or {}
    name = data.get("name", "").strip()
    category = data.get("category", "General").strip()
    unit = data.get("unit", "kg").strip()

    if not name:
        return jsonify({"success": False, "error": "Product name is required"}), 400

    try:
        stock = float(data.get("stock", 0))
        price = float(data.get("price", 0))
        cost_price = float(data.get("cost_price", price * 0.8))
        low_stock_threshold = float(data.get("low_stock_threshold", 5))
    except (ValueError, TypeError):
        return jsonify({"success": False, "error": "Invalid numeric product values"}), 400

    if stock < 0:
        return jsonify({"success": False, "error": "Stock cannot be negative"}), 400

    conn = get_db_connection()
    cursor = conn.cursor()

    # Check if product exists
    cursor.execute("SELECT id FROM products WHERE LOWER(name) = LOWER(?)", (name,))
    existing = cursor.fetchone()

    if existing:
        cursor.execute("""
            UPDATE products
            SET category = ?, stock = ?, unit = ?, price = ?, cost_price = ?, low_stock_threshold = ?
            WHERE id = ?
        """, (category, stock, unit, price, cost_price, low_stock_threshold, existing["id"]))
        product_id = existing["id"]
        message = f"Product '{name}' updated successfully."
    else:
        cursor.execute("""
            INSERT INTO products (name, category, stock, unit, price, cost_price, low_stock_threshold)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (name, category, stock, unit, price, cost_price, low_stock_threshold))
        product_id = cursor.lastrowid
        message = f"Product '{name}' added to inventory."

    conn.commit()
    cursor.execute("SELECT * FROM products WHERE id = ?", (product_id,))
    saved_product = dict(cursor.fetchone())
    conn.close()

    return jsonify({"success": True, "message": message, "product": saved_product}), 200

@app.route("/api/voice/process", methods=["POST"])
def process_voice():
    data = request.get_json() or {}
    text = data.get("text", "").strip()

    if not text:
        return jsonify({"success": False, "error": "Spoken text is required"}), 400

    result = process_voice_input(text)

    # Cross-reference with existing inventory if it's a sale
    if result.get("success") and result.get("parsed") and result["parsed"]["type"] == "sale":
        product_name = result["parsed"]["product_name"]
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT id, name, stock, unit, price FROM products WHERE LOWER(name) = LOWER(?)", (product_name,))
        match = cursor.fetchone()
        if match:
            result["parsed"]["inventory_match"] = {
                "id": match["id"],
                "name": match["name"],
                "available_stock": match["stock"],
                "unit": match["unit"],
                "unit_price": match["price"]
            }
        else:
            result["parsed"]["inventory_match"] = None
        conn.close()

    return jsonify(result), 200

# Serve frontend build if dist folder exists
@app.route("/", defaults={"path": ""})
@app.route("/<path:path>")
def serve_frontend(path):
    dist_dir = FRONTEND_DIST if os.path.exists(FRONTEND_DIST) else None
    if dist_dir and path != "" and os.path.exists(os.path.join(dist_dir, path)):
        return send_from_directory(dist_dir, path)
    if dist_dir and os.path.exists(os.path.join(dist_dir, "index.html")):
        return send_from_directory(dist_dir, "index.html")
    return jsonify({
        "message": "BolSahayak AI API Server Running. Connect React Frontend on port 3000.",
        "endpoints": ["/api/health", "/api/dashboard", "/api/sales", "/api/expenses", "/api/inventory", "/api/voice/process"]
    }), 200

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    print(f"BolSahayak AI Backend starting on http://0.0.0.0:{port}")
    app.run(host="0.0.0.0", port=port, debug=False)
