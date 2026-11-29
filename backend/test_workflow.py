import requests
import json
import time

BASE_URL = "http://127.0.0.1:3000"

def run_tests():
    print("=" * 60)
    print("Running BolSahayak AI Full End-to-End Verification")
    print("=" * 60)

    # 1. Health check
    print("\n[Step 1] Checking /api/health...")
    res = requests.get(f"{BASE_URL}/api/health", timeout=5)
    assert res.status_code == 200, f"Expected 200, got {res.status_code}"
    print(" Health check passed:", res.json())

    # 2. Initial Dashboard state
    print("\n[Step 2] Checking /api/dashboard baseline...")
    res = requests.get(f"{BASE_URL}/api/dashboard", timeout=5)
    assert res.status_code == 200
    dash_before = res.json()["metrics"]
    print(f" Initial today_sales: ₹{dash_before['today_sales']}, total_transactions: {dash_before['total_transactions']}")

    # 3. Voice Processing Scenario: "Aaj 5 kilo chawal 850 rupaye mein becha."
    phrase = "Aaj 5 kilo chawal 850 rupaye mein becha."
    print(f"\n[Step 3] Testing Voice Processing with phrase: '{phrase}'...")
    res = requests.post(f"{BASE_URL}/api/voice/process", json={"text": phrase}, timeout=5)
    assert res.status_code == 200
    voice_data = res.json()
    print(" Voice Processing Result:")
    print(json.dumps(voice_data, indent=2))

    parsed = voice_data["parsed"]
    assert parsed["type"] == "sale", f"Expected 'sale', got {parsed['type']}"
    assert parsed["product_name"] == "Chawal", f"Expected 'Chawal', got {parsed['product_name']}"
    assert parsed["quantity"] == 5.0, f"Expected 5.0, got {parsed['quantity']}"
    assert parsed["unit"] == "kg", f"Expected 'kg', got {parsed['unit']}"
    assert parsed["amount"] == 850.0, f"Expected 850.0, got {parsed['amount']}"
    print(" Natural language extraction verified with 100% accuracy!")

    # 4. Check initial stock for Chawal
    print("\n[Step 4] Checking initial stock for 'Chawal' in inventory...")
    res = requests.get(f"{BASE_URL}/api/inventory", timeout=5)
    assert res.status_code == 200
    chawal_item = next((p for p in res.json()["products"] if p["name"].lower() == "chawal"), None)
    assert chawal_item is not None, "Chawal must be in inventory"
    stock_before = chawal_item["stock"]
    print(f" Initial Chawal stock: {stock_before} {chawal_item['unit']}")

    # 5. Confirm and Save Transaction
    print("\n[Step 5] Simulating User Confirmation -> Saving Sale...")
    sale_payload = {
        "product_name": parsed["product_name"],
        "quantity": parsed["quantity"],
        "unit": parsed["unit"],
        "amount": parsed["amount"],
        "source": "voice",
        "notes": f"Voice spoken: '{phrase}'"
    }
    res = requests.post(f"{BASE_URL}/api/sales", json=sale_payload, timeout=5)
    assert res.status_code == 201
    sale_result = res.json()
    print(" Sale successfully saved:", sale_result["message"])
    print(f" Remaining stock reported: {sale_result['remaining_stock']} {parsed['unit']}")

    # 6. Verify inventory reduction in database
    print("\n[Step 6] Verifying inventory stock auto-reduction in DB...")
    res = requests.get(f"{BASE_URL}/api/inventory", timeout=5)
    chawal_after = next((p for p in res.json()["products"] if p["name"].lower() == "chawal"), None)
    expected_stock = stock_before - parsed["quantity"]
    assert chawal_after["stock"] == expected_stock, f"Expected {expected_stock}, got {chawal_after['stock']}"
    print(f" Stock successfully reduced from {stock_before} kg to {chawal_after['stock']} kg!")

    # 7. Verify Dashboard Update
    print("\n[Step 7] Verifying Dashboard sales update...")
    res = requests.get(f"{BASE_URL}/api/dashboard", timeout=5)
    dash_after = res.json()["metrics"]
    expected_sales = dash_before["today_sales"] + 850.0
    assert dash_after["today_sales"] == expected_sales, f"Expected ₹{expected_sales}, got ₹{dash_after['today_sales']}"
    assert dash_after["total_transactions"] == dash_before["total_transactions"] + 1
    print(f" Dashboard updated: today_sales = ₹{dash_after['today_sales']} (+₹850), transactions = {dash_after['total_transactions']}")

    # 8. Test Expense Scenario
    expense_phrase = "dukan ka bijli bill 1200 rupaye diya"
    print(f"\n[Step 8] Testing Expense Processing: '{expense_phrase}'...")
    res = requests.post(f"{BASE_URL}/api/voice/process", json={"text": expense_phrase}, timeout=5)
    assert res.status_code == 200
    exp_parsed = res.json()["parsed"]
    assert exp_parsed["type"] == "expense"
    assert exp_parsed["amount"] == 1200.0
    print(f" Expense extracted: {exp_parsed['category']}, ₹{exp_parsed['amount']}")

    # Save expense
    res = requests.post(f"{BASE_URL}/api/expenses", json={
        "category": exp_parsed["category"],
        "amount": exp_parsed["amount"],
        "description": exp_parsed["description"],
        "source": "voice"
    }, timeout=5)
    assert res.status_code == 201
    print(" Expense recorded successfully in database.")

    # 9. Verify Frontend UI Static Serving on port 3000
    print("\n[Step 9] Verifying Frontend HTML serving at root '/'...")
    res = requests.get(f"{BASE_URL}/", timeout=5)
    assert res.status_code == 200
    assert "BolSahayak AI" in res.text
    print(" Frontend HTML correctly served on root URL!")

    print("\n" + "=" * 60)
    print("ALL 9 END-TO-END VERIFICATION CHECKS PASSED PERFECTLY!")
    print("=" * 60)

if __name__ == "__main__":
    run_tests()
