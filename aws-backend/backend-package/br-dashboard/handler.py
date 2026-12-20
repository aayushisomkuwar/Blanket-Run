from datetime import datetime
from common import *

DONE = ("Delivered", "Receipt Confirmed")
COLORS = ["#263D32", "#718B73", "#D99A61", "#A7B1A6", "#8C918A", "#B5C4B1"]

def card(l, v, s): return {"label": l, "value": v, "subtitle": s}

def stats(event):
    uid, role = require(event, *ROLES)
    if role == "collection_centre":
        inv = query_all(table("INVENTORY_TABLE"), "centreId-index", "centreId", uid)
        pk = [p for p in scan_all(table("PICKUPS_TABLE")) if p["collectionCentreId"] == uid]
        cards = [card("Registered batches", len(inv), "Donation batches logged"),
                 card("Active categories", len({i["category"] for i in inv}), "Categories in stock"),
                 card("Available batches", sum(1 for i in inv if int(i["remainingQuantity"]) > 0), "Still have stock"),
                 card("Allocated units", sum(int(i["allocatedQuantity"]) for i in inv), "Promised to shelters"),
                 card("Pending pickups", sum(1 for p in pk if p["status"] not in DONE), "Waiting or on the way"),
                 card("Completed pickups", sum(1 for p in pk if p["status"] in DONE), "Delivered to shelters")]
    elif role == "shelter":
        rq = query_all(table("REQUESTS_TABLE"), "shelterId-index", "shelterId", uid)
        pk = [p for p in scan_all(table("PICKUPS_TABLE")) if p["shelterId"] == uid]
        cards = [card("Total requirements", len(rq), "Requests posted"),
                 card("Fulfilled requirements", sum(1 for r in rq if int(r["remainingQuantity"]) == 0), "Fully allocated"),
                 card("Pending requirements", sum(1 for r in rq if int(r["remainingQuantity"]) > 0), "Still need items"),
                 card("Incoming deliveries", sum(1 for p in pk if p["status"] not in DONE), "On the way to you")]
    else:
        av = query_all(table("PICKUPS_TABLE"), "status-index", "status", "Available")
        ds = query_all(table("DELIVERIES_TABLE"), "volunteerId-index", "volunteerId", uid)
        cards = [card("Available pickups", len(av), "Open for you to claim"),
                 card("My claimed pickups", sum(1 for d in ds if d["currentStage"] == "Pickup Claimed"), "Not collected yet"),
                 card("Active deliveries", sum(1 for d in ds if d["currentStage"] not in DONE + ("Pickup Claimed",)), "Being delivered"),
                 card("Completed deliveries", sum(1 for d in ds if d["currentStage"] in DONE), "Delivered by you")]
    return 200, {"dataSource": "aws", "cards": cards}

def month(d): return datetime.strptime(d[:10], "%Y-%m-%d").strftime("%b")

def impact(event):
    require(event, *ROLES)
    inv = scan_all(table("INVENTORY_TABLE")); rq = scan_all(table("REQUESTS_TABLE")); pk = scan_all(table("PICKUPS_TABLE"))
    trend = {}
    def pt(m): return trend.setdefault(m, {"month": m, "registered": 0, "allocated": 0, "deliveries": 0})
    for i in inv:
        p = pt(month(i["dateAdded"])); p["registered"] += int(i["quantity"]); p["allocated"] += int(i["allocatedQuantity"])
    for p in pk:
        if p["status"] in DONE: pt(month(p["pickupDeadline"]))["deliveries"] += 1
    cats = {}
    for i in inv:
        c = cats.setdefault(i["category"], {"v": 0, "a": 0, "r": 0})
        c["v"] += int(i["quantity"]); c["a"] += int(i["allocatedQuantity"]); c["r"] += int(i["remainingQuantity"])
    cnt = lambda *s: sum(1 for p in pk if p["status"] in s)
    return 200, {"dataSource": "aws", "periodLabel": "All time", "totalBatches": len(inv),
        "totalUnitsCollected": sum(int(i["quantity"]) for i in inv),
        "totalUnitsAllocated": sum(int(i["allocatedQuantity"]) for i in inv),
        "distinctItemTypes": len({i["itemKey"] for i in inv}),
        "activePickups": sum(1 for p in pk if p["status"] not in DONE),
        "confirmedDeliveries": cnt("Receipt Confirmed"), "sheltersWithRequests": len({r["shelterId"] for r in rq}),
        "activeCategories": len(cats), "monthlyTrends": list(trend.values()),
        "categoryDistribution": [{"name": n, "value": c["v"], "color": COLORS[k % 6]} for k, (n, c) in enumerate(cats.items())],
        "deliveryBreakdown": [{"name": "Confirmed", "count": cnt("Receipt Confirmed"), "color": "#263D32"},
                              {"name": "Awaiting Receipt", "count": cnt("Delivered"), "color": "#D99A61"},
                              {"name": "In Transit", "count": cnt("Claimed", "Collected", "In Transit"), "color": "#718B73"},
                              {"name": "Available Pickups", "count": cnt("Available"), "color": "#A7B1A6"}],
        "allocationProgress": [{"category": n, "allocated": c["a"], "remaining": c["r"]} for n, c in cats.items()]}

lambda_handler = make_handler({("GET", "/dashboard/stats"): stats, ("GET", "/analytics/impact"): impact,
                               ("GET", "/notifications"): lambda e: (require(e, *ROLES) and (200, []))})
