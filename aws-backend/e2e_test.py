"""Blanket Run end-to-end + concurrency test.  Usage: python e2e_test.py https://<id>.execute-api.ap-south-1.amazonaws.com/prod"""
import sys, json, time, threading, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor

BASE = sys.argv[1].rstrip("/") if len(sys.argv) > 1 else open("api-url.txt").read().strip()
S = str(int(time.time())); PW = "Test1234"; fails = []

def call(method, path, token=None, body=None):
    h = {"Content-Type": "application/json"}
    if token: h["Authorization"] = "Bearer " + token
    r = urllib.request.Request(BASE + path, method=method, headers=h,
                               data=json.dumps(body).encode() if body is not None else None)
    try:
        with urllib.request.urlopen(r, timeout=30) as x: return x.status, json.loads(x.read() or "null")
    except urllib.error.HTTPError as e:
        try: return e.code, json.loads(e.read())
        except Exception: return e.code, {}

def check(name, ok, extra=""):
    print(("PASS  " if ok else "FAIL  ") + name + ("" if ok else f"   -> {extra}"))
    if not ok: fails.append(name)

def signup(role, tag):
    st, r = call("POST", "/auth/signup", body={"fullName": f"Test {tag}", "email": f"br.{tag}.{S}@example.com",
        "password": PW, "role": role, "organizationName": f"Test {tag} Org", "location": "Kothrud, Pune",
        "contactNumber": "+91 90000 00000"})
    assert st == 201, (tag, st, r)
    return r["idToken"], r["user"]["id"]

print("== Setup: creating users ==")
centre, _ = signup("collection_centre", "centre"); shelter, _ = signup("shelter", "shelter")
vols = [signup("volunteer", f"vol{i}")[0] for i in range(10)]
check("duplicate email rejected (409)", call("POST", "/auth/signup", body={"fullName": "x", "email": f"br.centre.{S}@example.com",
      "password": PW, "role": "shelter", "location": "a", "contactNumber": "1"})[0] == 409)
check("login works", call("POST", "/auth/login", body={"email": f"br.centre.{S}@example.com", "password": PW})[0] == 200)
check("wrong password -> 401", call("POST", "/auth/login", body={"email": f"br.centre.{S}@example.com", "password": "Nope1234"})[0] == 401)
check("no token -> 401", call("GET", "/inventory")[0] == 401)
check("volunteer cannot add stock -> 403", call("POST", "/inventory", vols[0], {})[0] == 403)

print("\n== 1-2. Add donations and verify ==")
blk, jk = f"Test Blanket {S}", f"Test Jacket {S}"
mk = lambda n, q, u, c: call("POST", "/inventory", centre, {"itemName": n, "category": c, "quantity": q, "unit": u,
                             "condition": "New", "dateAdded": time.strftime("%Y-%m-%d")})
st, A = mk(blk, 50, "pieces", "Bedding"); check("create batch A (201)", st == 201 and A["remainingQuantity"] == 50 and A["status"] == "Available", A)
st, B = mk(jk, 10, "pieces", "Winter Clothing"); check("create batch B (201)", st == 201, B)
check("quantity 0 rejected (400)", mk("x", 0, "pieces", "Other")[0] == 400)
st, lst = call("GET", "/inventory", centre); check("GET /inventory lists both batches", st == 200 and {i["id"] for i in lst} >= {A["id"], B["id"]})
check("GET /inventory/{id}", call("GET", f"/inventory/{A['id']}", centre)[1].get("itemName") == blk)

print("\n== 3. Shelter requests ==")
rq = lambda n, q: call("POST", "/shelters/requests", shelter, {"itemName": n, "category": "Bedding", "quantityRequired": q,
      "unit": "pieces", "urgency": "Critical", "requiredDate": "2026-12-31", "location": "Shivajinagar, Pune"})
st, R1 = rq(blk, 30); check("request R1 (201, Pending)", st == 201 and R1["fulfilmentStatus"] == "Pending", R1)
st, R2 = rq(jk, 10); st, R3 = rq(jk, 10); check("requests R2, R3 created", R2.get("id") and R3.get("id"))
st, sg = call("GET", "/allocations/suggestions", centre)
m = [x for x in sg["suggestions"] if x["requestId"] == R1["id"]]
check("suggestion for R1 = 30 from batch A", st == 200 and m and m[0]["suggestedAllocation"] == 30 and m[0]["sourceInventoryId"] == A["id"], sg)

print("\n== 4-5. Allocation + pickup ==")
al = lambda rid, iid, q, tok=None: call("POST", "/allocations", tok or centre, {"requestId": rid, "inventoryId": iid, "itemKey": None, "unit": "pieces", "quantity": q})
st, r = al(R1["id"], A["id"], 30); check("allocate 30 -> 201 + Available pickup", st == 201 and r["pickup"]["status"] == "Available", r)
P1 = r["pickup"]
check("batch A now 30 remaining / Partially Allocated", call("GET", f"/inventory/{A['id']}", centre)[1]["remainingQuantity"] == 30)
check("over-allocation (31 of 30 left... request full) -> 409", al(R1["id"], A["id"], 1)[0] == 409)
check("mismatched item (R2 jacket vs batch A blanket) -> 409", al(R2["id"], A["id"], 1)[0] == 409)

print("\n== RACE 1: two allocations of 10 from a 10-unit batch ==")
bar = threading.Barrier(2)
def go(rid):
    bar.wait(); return al(rid, B["id"], 10)
with ThreadPoolExecutor(2) as ex: res = list(ex.map(go, [R2["id"], R3["id"]]))
codes = sorted(c for c, _ in res); print("   status codes:", codes)
check("exactly one allocation wins (201) and one fails (409)", codes == [201, 409])
b = call("GET", f"/inventory/{B['id']}", centre)[1]
check("batch B: allocated 10, remaining 0 (never negative / never 20)", b["allocatedQuantity"] == 10 and b["remainingQuantity"] == 0, b)
reqs = {r["id"]: r for r in call("GET", "/shelters/requests", shelter)[1]}
check("only the winning request was updated (no partial writes)",
      sorted([reqs[R2["id"]]["quantityAllocated"], reqs[R3["id"]]["quantityAllocated"]]) == [0, 10], (reqs[R2["id"]], reqs[R3["id"]]))
P2 = next(p for p in call("GET", "/pickups", centre)[1] if p["inventoryId"] == B["id"])

print("\n== 6-7. RACE 2: 10 volunteers claim the same pickup ==")
bar = threading.Barrier(10)
def claim(tok):
    bar.wait(); return call("POST", f"/pickups/{P1['id']}/claim", tok)
with ThreadPoolExecutor(10) as ex: res = list(ex.map(claim, vols))
codes = sorted(c for c, _ in res); print("   status codes:", codes)
check("exactly 1 claim succeeds (200), 9 fail (409)", codes == [200] + [409] * 9)
win = vols[[c for c, _ in res].index(200)]; lose = next(v for v, (c, _) in zip(vols, res) if c == 409)
check("losing message is clear", [r for c, r in res if c == 409][0].get("message", "").startswith("This pickup has already"))
check("only ONE delivery record exists for the pickup", sum(1 for d in call("GET", "/deliveries/my", win)[1] if d["pickupId"] == P1["id"]) == 1
      and all(not [d for d in call("GET", "/deliveries/my", v)[1] if d["pickupId"] == P1["id"]] for v in vols if v != win))
check("later claim also 409", call("POST", f"/pickups/{P1['id']}/claim", lose)[0] == 409)
check("claim of unknown pickup -> 404", call("POST", "/pickups/PKP-000000/claim", lose)[0] == 404)

print("\n== 8. Delivery stages ==")
D = next(d for d in call("GET", "/deliveries/my", win)[1] if d["pickupId"] == P1["id"])
st = lambda stage, tok=win: call("PATCH", f"/deliveries/{D['id']}/status", tok, {"stage": stage})
check("skipping a stage -> 400", st("Delivered")[0] == 400)
check("other volunteer cannot update -> 403", st("Items Collected", lose)[0] == 403)
check("Items Collected -> 200", st("Items Collected")[0] == 200)
check("repeat same stage -> 409", st("Items Collected")[0] == 409)
check("In Transit -> 200", st("In Transit")[0] == 200)
s, d = st("Delivered"); check("Delivered -> 200, timeline filled", s == 200 and d["timeline"][3]["timestamp"], d)
check("pickup status synced to Delivered", [p for p in call("GET", "/pickups", centre)[1] if p["id"] == P1["id"]][0]["status"] == "Delivered")
check("volunteer cannot confirm receipt -> 403", call("POST", f"/deliveries/{D['id']}/confirm-receipt", win, {})[0] == 403)
s, d = call("POST", f"/deliveries/{D['id']}/confirm-receipt", shelter, {"notes": "All good"}); check("shelter confirms receipt -> 200", s == 200 and d["currentStage"] == "Receipt Confirmed", d)
check("confirming twice -> 409", call("POST", f"/deliveries/{D['id']}/confirm-receipt", shelter, {})[0] == 409)

print("\n== 9. Dashboard ==")
cards = lambda tok: {c["label"]: c["value"] for c in call("GET", "/dashboard/stats", tok)[1]["cards"]}
c = cards(centre); print("   centre:", c)
check("centre: 2 batches, 40 allocated, 1 pending, 1 completed", c["Registered batches"] == 2 and c["Allocated units"] == 40 and c["Pending pickups"] == 1 and c["Completed pickups"] == 1)
c = cards(shelter); print("   shelter:", c)
check("shelter: 3 requirements, 2 fulfilled, 1 pending, 1 incoming", c["Total requirements"] == 3 and c["Fulfilled requirements"] == 2 and c["Pending requirements"] == 1 and c["Incoming deliveries"] == 1)
c = cards(win); print("   winner volunteer:", c); check("volunteer: 1 completed delivery", c["Completed deliveries"] == 1)
s, a = call("GET", "/analytics/impact", centre)
check("analytics has dataSource aws and totals", s == 200 and a["dataSource"] == "aws" and a["totalUnitsCollected"] >= 60 and a["confirmedDeliveries"] >= 1, a)

print("\n" + ("ALL TESTS PASSED" if not fails else f"{len(fails)} FAILED: {fails}"))
sys.exit(1 if fails else 0)
