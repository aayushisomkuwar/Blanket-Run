"""Creates demo accounts + sample data. Safe to rerun (reuses accounts, skips duplicates).
Usage: python seed_demo.py $(cat api-url.txt)"""
import sys, json, urllib.request, urllib.error
BASE = sys.argv[1].rstrip("/"); PW = "Demo1234"

def call(m, p, tok=None, body=None):
    h = {"Content-Type": "application/json"}
    if tok: h["Authorization"] = "Bearer " + tok
    r = urllib.request.Request(BASE + p, method=m, headers=h, data=json.dumps(body).encode() if body is not None else None)
    try:
        with urllib.request.urlopen(r, timeout=30) as x: return x.status, json.loads(x.read())
    except urllib.error.HTTPError as e: return e.code, json.loads(e.read() or "{}")

def account(email, role, name, org, loc, phone):
    st, r = call("POST", "/auth/signup", body={"fullName": name, "email": email, "password": PW, "role": role,
                 "organizationName": org, "location": loc, "contactNumber": phone})
    if st == 409: st, r = call("POST", "/auth/login", body={"email": email, "password": PW})
    assert st in (200, 201), (email, st, r)
    print("ready:", email); return r["idToken"]

c = account("demo.centre@blanketrun.example", "collection_centre", "Priya Kulkarni", "Northside Community Collection Hub", "Kothrud, Pune", "+91 98200 11001")
s = account("demo.shelter@blanketrun.example", "shelter", "David Fernandes", "St. Jude Night Shelter", "Shivajinagar, Pune", "+91 98200 22819")
account("demo.volunteer1@blanketrun.example", "volunteer", "Ananya Deshmukh", None, "Pune", "+91 98200 33945")
account("demo.volunteer2@blanketrun.example", "volunteer", "Rohan Patil", None, "Pune", "+91 98200 33946")

if call("GET", "/inventory", c)[1]:
    print("Data already exists - skipping sample data."); sys.exit()
inv = {}
for n, cat, q, u in [("Blankets", "Bedding", 50, "pieces"), ("Jackets", "Winter Clothing", 30, "pieces"), ("Hygiene kits", "Hygiene Essentials", 40, "kits")]:
    st, r = call("POST", "/inventory", c, {"itemName": n, "category": cat, "quantity": q, "unit": u, "condition": "Cleaned & Ready", "dateAdded": "2026-12-15"})
    inv[n] = r["id"]
req = {}
for n, cat, q, u, urg in [("Blankets", "Bedding", 30, "pieces", "Critical"), ("Jackets", "Winter Clothing", 20, "pieces", "High"),
                          ("Hygiene kits", "Hygiene Essentials", 15, "kits", "Medium"), ("Rice", "Food Essentials", 25, "kg", "Normal")]:
    st, r = call("POST", "/shelters/requests", s, {"itemName": n, "category": cat, "quantityRequired": q, "unit": u, "urgency": urg,
                 "requiredDate": "2026-12-28", "location": "Shivajinagar, Pune"})
    req[n] = r["id"]
for n, q in [("Blankets", 30), ("Hygiene kits", 15)]:     # leave Jackets for the live demo
    print("allocate", n, call("POST", "/allocations", c, {"requestId": req[n], "inventoryId": inv[n], "unit": "x", "quantity": q})[0])
print("\nDONE. Passwords for all demo accounts:", PW)
