from botocore.exceptions import ClientError
from common import *

OPTIONAL = ["specifications", "size", "notes"]

def list_reqs(event):
    uid, role = require(event, "shelter", "collection_centre")
    t = table("REQUESTS_TABLE")
    items = query_all(t, "shelterId-index", "shelterId", uid) if role == "shelter" else scan_all(t)
    items.sort(key=lambda r: (r["requestDate"], r["id"]), reverse=True)
    return 200, [req_view(r) for r in items]

def create(event):
    uid, _ = require(event, "shelter"); b = body(event)
    name = text(b, "itemName", True, "Item name"); unit = text(b, "unit", True, "Unit")
    qty = whole(b.get("quantityRequired"), "Quantity required")
    p = profile(uid)
    item = {"id": new_id("REQ"), "shelterId": uid, "shelterName": p.get("organizationName") or p["fullName"],
            "itemKey": item_key(name, unit), "itemName": name, "unit": unit,
            "category": choice(b.get("category"), CATEGORIES, "category"),
            "isCustomItem": bool(b.get("isCustomItem", False)), "quantityRequired": qty,
            "quantityAllocated": 0, "remainingQuantity": qty,
            "urgency": choice(b.get("urgency"), URGENCIES, "urgency"),
            "requiredDate": date_ok(b.get("requiredDate"), "Required date"), "requestDate": today(),
            "location": text(b, "location", True, "Location")}
    for f in OPTIONAL:
        v = text(b, f)
        if v: item[f] = v
    table("REQUESTS_TABLE").put_item(Item=item, ConditionExpression="attribute_not_exists(id)")
    return 201, req_view(item)

def update(event):
    uid, _ = require(event, "shelter"); rid = path_id(event); b = body(event)
    t = table("REQUESTS_TABLE"); cur = t.get_item(Key={"id": rid}).get("Item")
    if not cur: raise ApiError(404, "Request not found.")
    if cur["shelterId"] != uid: raise ApiError(403, "This request belongs to another shelter.")
    f = {}
    for k in ["itemName", "unit", "location"]:
        if k in b: f[k] = text(b, k, True, k)
    if "quantityRequired" in b: f["quantityRequired"] = whole(b["quantityRequired"], "Quantity required")
    if "category" in b: f["category"] = choice(b["category"], CATEGORIES, "category")
    if "urgency" in b: f["urgency"] = choice(b["urgency"], URGENCIES, "urgency")
    if "requiredDate" in b: f["requiredDate"] = date_ok(b["requiredDate"], "Required date")
    if "isCustomItem" in b: f["isCustomItem"] = bool(b["isCustomItem"])
    for k in OPTIONAL:
        if k in b: f[k] = text(b, k) or ""
    if not f: raise ApiError(400, "Nothing to update.")
    alloc = int(cur["quantityAllocated"])
    for k in ("itemName", "unit"):          # the edit form resends unchanged values: ignore those
        if k in f and f[k] == cur[k]: del f[k]
    if not f: return 200, req_view(cur)
    vals = {":me": uid}; cond = "shelterId = :me"
    key_changed = "itemName" in f or "unit" in f
    if key_changed:
        if alloc > 0: raise ApiError(400, "Name and unit cannot change after stock has been allocated.")
        f["itemKey"] = item_key(f.get("itemName", cur["itemName"]), f.get("unit", cur["unit"]))
        cond += " AND quantityAllocated = :zero"; vals[":zero"] = 0
    if "quantityRequired" in f:
        if f["quantityRequired"] < alloc:
            raise ApiError(400, f"Quantity required cannot be lower than already allocated ({alloc} {cur['unit']}).")
        cond += " AND quantityAllocated <= :newq"; vals[":newq"] = f["quantityRequired"]
    expr, names, v2 = build_update(f, "remainingQuantity = :newrem - quantityAllocated" if "quantityRequired" in f else "")
    vals.update(v2)
    if "quantityRequired" in f: vals[":newrem"] = f["quantityRequired"]
    try:
        r = t.update_item(Key={"id": rid}, UpdateExpression=expr, ExpressionAttributeNames=names,
                          ExpressionAttributeValues=vals, ConditionExpression=cond, ReturnValues="ALL_NEW")
    except ClientError as e:
        if e.response["Error"]["Code"] == "ConditionalCheckFailedException":
            raise ApiError(409, "Stock was allocated while you were editing. Please refresh and try again.")
        raise
    return 200, req_view(r["Attributes"])

lambda_handler = make_handler({("GET", "/shelters/requests"): list_reqs, ("POST", "/shelters/requests"): create,
                               ("PATCH", "/shelters/requests/{id}"): update})
