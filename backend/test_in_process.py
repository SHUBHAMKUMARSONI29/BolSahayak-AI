import os
import sys
import json

sys.path.insert(0, os.path.dirname(__file__))

from app import app
from database import get_db_connection

def test_bolsahayak():
    print("=" * 60)
    print("Running BolSahayak AI In-Process Verification Suite")
    print("=" * 60)

    client = app.test_client()

    # 1. Health Check
    print("\n[Test 1] GET /api/health")
    res = client.get("/api/health")
    assert res.status_code == 200, f"Expected 200, got {res.status_code}"
    health_json = res.get_json()
    assert health_json["status"] == "healthy"
    print(" PASSED: Health status:", health_json)

    # 2. Initial Dashboard State
    print("\n[Test 2] GET /api/dashboard")
    res = client.get("/api/dashboard")
    assert res.status_code == 200
    dash_data = res.get_json()
    initial_sales = dash_data["metrics"]["today_sales"]
    initial_tx_count = dash_data["metrics"]["total_transactions"]
    print(f" PASSED: Baseline today_sales = ₹{initial_sales}, total_transactions = {initial_tx_count}")

    # 3. Main End-to-End Voice Scenario: "Aaj 5 kilo chawal 850 rupaye mein becha."
    target_phrase = "Aaj 5 kilo chawal 850 rupaye mein becha."
    print(f"\n[Test 3] POST /api/voice/process with phrase: '{target_phrase}'")
    res = client.post("/api/voice/process", json={"text": target_phrase})
    assert res.status_code == 200
    voice_res = res.get_json()
    print(" Extracted Voice Result:")
    print(json.dumps(voice_res, indent=2))

    parsed = voice_res["parsed"]
    assert parsed["type"] == "sale", f"Expected sale, got {parsed['type']}"
    assert parsed["product_name"] == "Chawal", f"Expected Chawal, got {parsed['product_name']}"
    assert parsed["quantity"] == 5.0, f"Expected 5.0, got {parsed['quantity']}"
    assert parsed["unit"] == "kg", f"Expected kg, got {parsed['unit']}"
    assert parsed["amount"] == 850.0, f"Expected 850.0, got {parsed['amount']}"
    assert "Chawal" in voice_res["voice_response_hi"]
    print(" PASSED: Correctly extracted 5 kg Chawal ₹850 with Hindi/English voice confirmations.")

    # 4. Check initial stock of Chawal
    print("\n[Test 4] GET /api/inventory (check stock before sale)")
    res = client.get("/api/inventory")
    assert res.status_code == 200
    products = res.get_json()["products"]
    chawal_before = next((p for p in products if p["name"].lower() == "chawal"), None)
    assert chawal_before is not None, "Chawal must exist in seeded products"
    stock_before = chawal_before["stock"]
    print(f" PASSED: Chawal stock before sale = {stock_before} {chawal_before['unit']}")

    # 5. Confirm and Save Sale
    print("\n[Test 5] POST /api/sales (Save confirmed transaction)")
    sale_payload = {
        "product_name": parsed["product_name"],
        "quantity": parsed["quantity"],
        "unit": parsed["unit"],
        "amount": parsed["amount"],
        "source": "voice",
        "notes": f"Voice spoken: '{target_phrase}'"
    }
    res = client.post("/api/sales", json=sale_payload)
    assert res.status_code == 201
    sale_data = res.get_json()
    print(" PASSED: Sale saved successfully:", sale_data["message"])
    assert sale_data["remaining_stock"] == stock_before - parsed["quantity"]

    # 6. Verify inventory stock auto-reduction
    print("\n[Test 6] GET /api/inventory (verify automatic stock reduction)")
    res = client.get("/api/inventory")
    products_after = res.get_json()["products"]
    chawal_after = next((p for p in products_after if p["name"].lower() == "chawal"), None)
    expected_stock = stock_before - parsed["quantity"]
    assert chawal_after["stock"] == expected_stock, f"Expected {expected_stock}, got {chawal_after['stock']}"
    print(f" PASSED: Stock reduced from {stock_before} kg to {chawal_after['stock']} kg.")

    # 7. Negative Stock Prevention Check
    print("\n[Test 7] POST /api/sales (verify negative stock prevention)")
    excessive_sale = {
        "product_name": "Chawal",
        "quantity": chawal_after["stock"] + 100.0,
        "unit": "kg",
        "amount": 20000.0,
        "source": "voice"
    }
    res = client.post("/api/sales", json=excessive_sale)
    assert res.status_code == 400, "Should reject sale when quantity exceeds stock"
    print(" PASSED: Successfully prevented stock from becoming negative:", res.get_json()["error"])

    # 8. Verify Dashboard Update
    print("\n[Test 8] GET /api/dashboard (verify metrics update)")
    res = client.get("/api/dashboard")
    dash_after = res.get_json()["metrics"]
    expected_sales = initial_sales + 850.0
    assert dash_after["today_sales"] == expected_sales, f"Expected {expected_sales}, got {dash_after['today_sales']}"
    assert dash_after["total_transactions"] == initial_tx_count + 1
    print(f" PASSED: Today's sales updated by +₹850 (total: ₹{dash_after['today_sales']}), total tx: {dash_after['total_transactions']}.")

    # 9. Voice Expense Extraction & Recording
    expense_phrase = "dukan ka bijli bill 1200 rupaye diya"
    print(f"\n[Test 9] POST /api/voice/process with expense: '{expense_phrase}'")
    res = client.post("/api/voice/process", json={"text": expense_phrase})
    assert res.status_code == 200
    exp_data = res.get_json()["parsed"]
    assert exp_data["type"] == "expense"
    assert exp_data["amount"] == 1200.0
    print(f" PASSED: Extracted {exp_data['category']} expense of ₹{exp_data['amount']}.")

    # Record expense
    res = client.post("/api/expenses", json={
        "category": exp_data["category"],
        "amount": exp_data["amount"],
        "description": exp_data["description"],
        "source": "voice"
    })
    assert res.status_code == 201
    print(" PASSED: Recorded expense in database.")

    # 10. Verify Frontend Static Serving
    print("\n[Test 10] GET / (verify frontend HTML serving)")
    res = client.get("/")
    assert res.status_code == 200
    html_content = res.get_data(as_text=True)
    assert "BolSahayak AI" in html_content
    print(" PASSED: Root endpoint serves built React frontend HTML successfully.")

    print("\n" + "=" * 60)
    print("ALL 10 BOLSAHAYAK AI VERIFICATION TESTS PASSED SUCCESSFULLY! ")
    print("=" * 60)

if __name__ == "__main__":
    test_bolsahayak()
