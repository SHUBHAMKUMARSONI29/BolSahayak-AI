import os
import re
import json
import logging
import requests

logger = logging.getLogger(__name__)

# Hindi / Hinglish number mapping
HINDI_NUMBER_WORDS = {
    "ek": 1, "do": 2, "teen": 3, "chaar": 4, "char": 4, "paanch": 5, "panch": 5,
    "chhe": 6, "che": 6, "saat": 7, "sat": 7, "aath": 8, "ath": 8, "nau": 9,
    "das": 10, "gyarah": 11, "barah": 12, "terah": 13, "chaudah": 14, "pandrah": 15,
    "solah": 16, "satrah": 17, "atharah": 18, "unnees": 19, "bees": 20,
    "pachees": 25, "pachis": 25, "tees": 30, "pentees": 35, "chalis": 40,
    "paintalis": 45, "pachas": 50, "saath": 60, "sattar": 70, "assi": 80, "nabbe": 90,
    "sau": 100, "hazaar": 1000, "hazar": 1000,
    "aadha": 0.5, "adha": 0.5, "half": 0.5,
    "dedh": 1.5, "dhai": 2.5,
    "one": 1, "two": 2, "three": 3, "four": 4, "five": 5,
    "six": 6, "seven": 7, "eight": 8, "nine": 9, "ten": 10
}

# Unit normalizations
UNIT_MAP = {
    "kilo": "kg", "kilos": "kg", "kg": "kg", "kgs": "kg", "kilogram": "kg", "kilograms": "kg",
    "gram": "g", "grams": "g", "gm": "g", "gms": "g", "g": "g",
    "liter": "L", "litre": "L", "liters": "L", "litres": "L", "ltr": "L", "ltrs": "L", "l": "L",
    "packet": "packet", "packets": "packet", "pkt": "packet", "pkts": "packet",
    "piece": "piece", "pieces": "piece", "pc": "piece", "pcs": "piece", "nug": "piece",
    "darjan": "dozen", "dozen": "dozen",
    "bori": "bag", "bag": "bag", "bags": "bag", "kattah": "bag",
    "dabba": "box", "box": "box", "boxes": "box", "can": "can"
}

# Product synonyms mapping to standard inventory
PRODUCT_SYNONYMS = {
    "chawal": "Chawal",
    "rice": "Chawal",
    "basmati": "Chawal",
    "atta": "Atta",
    "aata": "Atta",
    "flour": "Atta",
    "gehu": "Atta",
    "dal": "Toor Dal",
    "daal": "Toor Dal",
    "toor dal": "Toor Dal",
    "arhar dal": "Toor Dal",
    "moong dal": "Toor Dal",
    "cheeni": "Sugar",
    "chini": "Sugar",
    "sugar": "Sugar",
    "shakkar": "Sugar",
    "tel": "Mustard Oil",
    "oil": "Mustard Oil",
    "sarson tel": "Mustard Oil",
    "mustard oil": "Mustard Oil",
    "refined oil": "Mustard Oil",
    "biscuit": "Parle-G Biscuit",
    "parle g": "Parle-G Biscuit",
    "parle-g": "Parle-G Biscuit",
    "cookies": "Parle-G Biscuit",
    "maggi": "Maggi 2-Min Noodles",
    "noodles": "Maggi 2-Min Noodles",
    "namak": "Tata Salt",
    "salt": "Tata Salt",
    "tata salt": "Tata Salt",
    "doodh": "Amul Milk",
    "milk": "Amul Milk",
    "amul milk": "Amul Milk",
    "chai": "Taj Mahal Tea",
    "chaipatti": "Taj Mahal Tea",
    "chai patti": "Taj Mahal Tea",
    "tea": "Taj Mahal Tea",
    "surf": "Surf Excel Detergent",
    "detergent": "Surf Excel Detergent",
    "surf excel": "Surf Excel Detergent",
    "sabun": "Lifebuoy Soap",
    "soap": "Lifebuoy Soap",
    "lifebuoy": "Lifebuoy Soap"
}

# Expense categories keywords
EXPENSE_KEYWORDS = {
    "bijli": ("Electricity & Utilities", "Bijli bill payment"),
    "light": ("Electricity & Utilities", "Electricity bill"),
    "electric": ("Electricity & Utilities", "Electric bill"),
    "bill": ("Electricity & Utilities", "Bill payment"),
    "kiraya": ("Shop Rent", "Shop rent payment"),
    "rent": ("Shop Rent", "Shop rent payment"),
    "chai": ("Refreshments & Tea", "Tea and snacks expense"),
    "nasta": ("Refreshments & Tea", "Tea and refreshments"),
    "tea": ("Refreshments & Tea", "Tea expense"),
    "auto": ("Transport & Logistics", "Auto / Delivery fare"),
    "tempo": ("Transport & Logistics", "Tempo freight charges"),
    "transport": ("Transport & Logistics", "Transportation cost"),
    "petrol": ("Fuel & Travel", "Petrol expense"),
    "diesel": ("Fuel & Travel", "Diesel expense"),
    "safai": ("Maintenance & Cleaning", "Shop cleaning expense"),
    "cleaning": ("Maintenance & Cleaning", "Cleaning supplies"),
    "labour": ("Labour & Wages", "Helper / Labour wages"),
    "helper": ("Labour & Wages", "Shop assistant wage"),
    "salary": ("Salary & Wages", "Staff salary payment")
}

def parse_with_gemini(text: str, api_key: str):
    """Optional Gemini API extraction when key is provided."""
    try:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={api_key}"
        prompt = f"""
You are BolSahayak AI, an intelligent kirana store voice assistant in India.
Analyze the following storekeeper utterance (which may be in Hindi, Hinglish, or English):
"{text}"

Identify whether this is a "sale" or an "expense".
Return strictly valid JSON with this exact schema:
{{
  "type": "sale" or "expense",
  "product_name": "Product Name in English/Hinglish (e.g. Chawal, Atta)",
  "quantity": numeric quantity (float/int),
  "unit": "kg", "g", "L", "packet", "piece", "dozen", or "bag",
  "amount": numeric rupees amount (float/int),
  "category": "General" or appropriate category,
  "description": "Short summary",
  "confidence": 0.95
}}

If it's an expense:
"product_name" should be "", "quantity" 0, "unit" "unit", "amount" numeric, "category" e.g. "Utilities" or "Rent".
Return ONLY the JSON string.
"""
        payload = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {"temperature": 0.1, "responseMimeType": "application/json"}
        }
        res = requests.post(url, json=payload, timeout=5)
        if res.status_code == 200:
            result = res.json()
            raw_content = result["candidates"][0]["content"]["parts"][0]["text"]
            parsed = json.loads(raw_content)
            parsed["parser_used"] = "gemini"
            parsed["raw_text"] = text
            return parsed
    except Exception as e:
        logger.warning(f"Gemini API parsing failed or unavailable ({e}), falling back to local NLP.")
    return None

def parse_with_local_nlp(text: str):
    """
    Robust deterministic rule-based NLP parser designed specifically for Kirana shopkeepers.
    Supports Hindi, Hinglish, English natural phrases.
    Example: 'Aaj 5 kilo chawal 850 rupaye mein becha.'
    """
    cleaned = text.strip()
    lower = cleaned.lower()

    # Detect if expense
    is_expense = False
    expense_match = None
    
    # Expense indicator words
    expense_words = ["kharcha", "kharch", "expense", "rent", "kiraya", "bijli", "light bill", "paid", "bhara"]
    for w in expense_words:
        if w in lower:
            is_expense = True
            break
            
    # Check for expense category match
    for kw, (cat, desc) in EXPENSE_KEYWORDS.items():
        if re.search(r'\b' + re.escape(kw) + r'\b', lower):
            is_expense = True
            expense_match = (cat, desc)
            break

    # If sentence ends with 'diya' and contains expense keywords or doesn't look like a product sale
    if ("diya" in lower or "gaya" in lower or "paid" in lower) and not any(s in lower for s in ["becha", "bika", "bikri", "sold", "sale"]):
        if any(kw in lower for kw in ["bill", "rent", "kiraya", "chai", "nasta", "auto", "petrol", "bijli"]):
            is_expense = True

    # 1. Parse Amount (Rupees / Rs / Rupaye)
    amount = 0.0
    
    # Match patterns like: "850 rupaye", "850 rs", "850/-", "₹850", "850 inr", "mein 850"
    amt_patterns = [
        r'(?:rs\.?|inr|₹|rupya|rupaye|rupees?)\s*([0-9]+(?:\.[0-9]+)?)',
        r'([0-9]+(?:\.[0-9]+)?)\s*(?:rs\.?|inr|₹|rupya|rupaye|rupees|rp)',
        r'([0-9]+(?:\.[0-9]+)?)\s*(?:mein|me|ka|ko)\s*(?:becha|bika|diya|bhara)',
        r'(?:mein|me|ka|for)\s*([0-9]+(?:\.[0-9]+)?)'
    ]
    
    for pat in amt_patterns:
        m = re.search(pat, lower)
        if m:
            try:
                amount = float(m.group(1))
                break
            except (ValueError, IndexError):
                pass

    # If amount still 0, search for words like "aath sau pachas" or numbers
    if amount == 0.0:
        # Check for numbers in string
        nums = re.findall(r'\b\d+(?:\.\d+)?\b', lower)
        if nums:
            # Usually the larger number is the price if there are multiple numbers
            floats = [float(n) for n in nums]
            if len(floats) >= 2:
                amount = max(floats)
            elif len(floats) == 1 and is_expense:
                amount = floats[0]

    # Process Expense
    if is_expense:
        cat = expense_match[0] if expense_match else "General Expenses"
        desc = expense_match[1] if expense_match else cleaned
        return {
            "type": "expense",
            "product_name": "",
            "quantity": 0,
            "unit": "unit",
            "amount": amount if amount > 0 else 0.0,
            "category": cat,
            "description": desc,
            "confidence": 0.92,
            "parser_used": "local_nlp",
            "raw_text": cleaned
        }

    # 2. Parse Quantity & Unit for Sale
    quantity = 1.0
    unit = "kg"
    
    # Look for number + unit pattern, e.g. "5 kilo", "5kg", "2 packet", "10 piece"
    unit_regex = r'\b(\d+(?:\.\d+)?)\s*(kilo|kg|kgs|kilogram|gram|gm|gms|g|liter|litre|ltr|l|packet|packets|pkt|pkts|piece|pieces|pc|pcs|bori|bag|dabba|can|dozen|darjan)\b'
    unit_match = re.search(unit_regex, lower)
    
    if unit_match:
        quantity = float(unit_match.group(1))
        unit = UNIT_MAP.get(unit_match.group(2), "kg")
    else:
        # Check Hindi word numbers + unit: e.g. "paanch kilo"
        hindi_num_regex = r'\b(' + '|'.join(HINDI_NUMBER_WORDS.keys()) + r')\s*(kilo|kg|kgs|kilogram|gram|gm|gms|g|liter|litre|ltr|l|packet|packets|pkt|pkts|piece|pieces|pc|pcs|bori|bag|dabba|can|dozen|darjan)\b'
        hindi_m = re.search(hindi_num_regex, lower)
        if hindi_m:
            word = hindi_m.group(1)
            quantity = float(HINDI_NUMBER_WORDS.get(word, 1))
            unit = UNIT_MAP.get(hindi_m.group(2), "kg")
        else:
            # Check standalone unit: e.g. "kilo" -> 1 kg
            for u_token, u_norm in UNIT_MAP.items():
                if re.search(r'\b' + re.escape(u_token) + r'\b', lower):
                    unit = u_norm
                    break

    # If amount was found as the only number and quantity was set to default 1,
    # but there are two numbers (e.g. "5 ... 850"), ensure quantity is the smaller number
    all_numbers = [float(x) for x in re.findall(r'\b\d+(?:\.\d+)?\b', lower)]
    if len(all_numbers) >= 2:
        # One is quantity, one is amount
        if not unit_match:
            quantity = min(all_numbers)
        if amount == 0.0 or amount == quantity:
            amount = max(all_numbers)

    # 3. Parse Product Name
    product_name = ""
    category = "General Kirana"

    # Match known product synonyms
    for syn, std_name in PRODUCT_SYNONYMS.items():
        if re.search(r'\b' + re.escape(syn) + r'\b', lower):
            product_name = std_name
            break

    # If not matched from predefined dictionary, extract intelligently
    if not product_name:
        # Remove common filler words: aaj, kal, becha, bika, rupaye, kilo, mein, etc.
        stop_words = [
            "aaj", "kal", "abhi", "becha", "bika", "bikri", "sold", "sale", "mein", "me", "ko",
            "ka", "ki", "ke", "rupaye", "rupya", "rupees", "rs", "inr", "kilo", "kg", "packet",
            "gram", "liter", "hai", "tha", "diya", "total", "cash", "udhar"
        ]
        tokens = re.findall(r'[a-zA-Z\u0900-\u097F]+', lower)
        candidate_tokens = [t for t in tokens if t not in stop_words and t not in HINDI_NUMBER_WORDS and t not in UNIT_MAP]
        if candidate_tokens:
            product_name = " ".join(candidate_tokens).capitalize()
        else:
            product_name = "Kirana Item"

    # Set appropriate categories
    if product_name in ["Chawal", "Atta", "Toor Dal", "Sugar"]:
        category = "Grains & Staples"
    elif product_name in ["Mustard Oil", "Amul Milk"]:
        category = "Dairy & Oils"
    elif product_name in ["Parle-G Biscuit", "Maggi 2-Min Noodles"]:
        category = "Snacks & Packaged"
    elif product_name in ["Tata Salt", "Taj Mahal Tea"]:
        category = "Beverages & Spices"

    return {
        "type": "sale",
        "product_name": product_name,
        "quantity": quantity,
        "unit": unit,
        "amount": amount,
        "category": category,
        "description": f"{quantity} {unit} {product_name} sale",
        "confidence": 0.96 if amount > 0 else 0.75,
        "parser_used": "local_nlp",
        "raw_text": cleaned
    }

def process_voice_input(text: str):
    """
    Main entry point for processing voice / text transcripts.
    Tries Gemini API if key is set, otherwise seamlessly uses local NLP parser.
    """
    if not text or not text.strip():
        return {
            "success": False,
            "error": "No speech transcript provided",
            "parsed": None
        }

    gemini_key = os.environ.get("GEMINI_API_KEY", "").strip()
    parsed = None

    if gemini_key:
        parsed = parse_with_gemini(text, gemini_key)

    if not parsed:
        parsed = parse_with_local_nlp(text)

    # Generate spoken confirmation response in Hindi/English
    if parsed["type"] == "sale":
        confirmation_msg = f"Haanji! {parsed['quantity']} {parsed['unit']} {parsed['product_name']}, {int(parsed['amount'])} rupaye mein darj kar li gayi hai."
        english_msg = f"Sale confirmed: {parsed['quantity']} {parsed['unit']} of {parsed['product_name']} for Rs. {int(parsed['amount'])}."
    else:
        confirmation_msg = f"{parsed['category']} ka {int(parsed['amount'])} rupaye ka kharcha darj ho gaya hai."
        english_msg = f"Expense confirmed: Rs. {int(parsed['amount'])} for {parsed['category']}."

    return {
        "success": True,
        "parsed": parsed,
        "voice_response_hi": confirmation_msg,
        "voice_response_en": english_msg
    }

if __name__ == "__main__":
    # Test main scenario
    test_phrase = "Aaj 5 kilo chawal 850 rupaye mein becha."
    res = process_voice_input(test_phrase)
    print("Test Result for 'Aaj 5 kilo chawal 850 rupaye mein becha.':")
    print(json.dumps(res, indent=2))

    # Test expense scenario
    test_expense = "dukan ka bijli bill 1200 rupaye diya"
    res2 = process_voice_input(test_expense)
    print("\nTest Result for 'dukan ka bijli bill 1200 rupaye diya':")
    print(json.dumps(res2, indent=2))
