from botocore.exceptions import ClientError
from common import *

FIELDS = ["itemName", "isCustomItem", "category", "quantity", "unit", "condition", "description",
          "size", "expiryDate", "dateAdded", "notes"]
OPTIONAL = ["condition", "description", "size", "expiryDate", "notes"]

def mine(event):
    uid, _ = require(event, "collection_centre"); return uid

def get_own(uid, iid):
    it = table("INVENTORY_TABLE").get_item(Key={"id": iid}).get("Item")
    if not it: raise ApiError(404, "Inventory batch not found.")
    if it["centreId"] != uid: raise ApiError(403, "This batch belongs to another centre.")
    return it

def list_items(event):
    uid = mine(event)
    items = query_all(table("INVENTORY_TABLE"), "centreId-index", "centreId", uid)
    items.sort(key=lambda i: (i["dateAdded"], i["id"]), reverse=True)
    return 200, [inv_view(i) for i in items]

def get_one(event):
    return 200, inv_view(get_own(mine(event), path_id(event)))

def create(event):
    uid = mine(event); b = body(event)
    name = text(b, "itemName", True, "Item name"); unit = text(b, "unit", True, "Unit")
    qty = whole(b.get("quantity"), "Quantity")
    cat = choice(b.get("category"), CATEGORIES, "category")
    added = date_ok(b.get("dateAdded") or today(), "Date added")
    p = profile(uid)
    item = {"id": new_id("DON"), "centreId": uid, "centreName": p.get("organizationName") or p["fullName"],
            "itemKey": item_key(name, unit), "itemName": name, "unit": unit, "category": cat,
            "isCustomItem": bool(b.get("isCustomItem", False)), "quantity": qty,
            "allocatedQuantity": 0, "remainingQuantity": qty, "dateAdded": added}
    for f in OPTIONAL:
        v = text(b, f)
        if v: item[f] = v
    table("INVENTORY_TABLE").put_item(Item=item, ConditionExpression="attribute_not_exists(id)")
    return 201, inv_view(item)

def update(event):
    uid = mine(event); iid = path_id(event); cur = get_own(uid, iid); b = body(event)
    f = {}
    for k in FIELDS:
        if k not in b: continue
        if k in ("itemName", "unit"): f[k] = text(b, k, True, k)
        elif k == "quantity": f[k] = whole(b[k], "Quantity")
        elif k == "category": f[k] = choice(b[k], CATEGORIES, "category")
        elif k == "isCustomItem": f[k] = bool(b[k])
        elif k == "dateAdded": f[k] = date_ok(b[k], "Date added")
        else: f[k] = text(b, k) or ""
    if not f: raise ApiError(400, "Nothing to update.")
    alloc = int(cur["allocatedQuantity"])
    for k in ("itemName", "unit"):          # the edit form resends unchanged values: ignore those
        if k in f and f[k] == cur[k]: del f[k]
    if not f: return 200, inv_view(cur)
    key_changed = ("itemName" in f or "unit" in f)
    if key_changed:
        if alloc > 0: raise ApiError(400, "Name and unit cannot change after stock has been allocated.")
        f["itemKey"] = item_key(f.get("itemName", cur["itemName"]), f.get("unit", cur["unit"]))
    names, vals, parts = {}, {}, []
    cond = "centreId = :me"; vals[":me"] = uid
    if "quantity" in f:
        if f["quantity"] < alloc:
            raise ApiError(400, f"Quantity cannot be lower than already allocated stock ({alloc} {cur['unit']}).")
        cond += " AND allocatedQuantity <= :newq"; vals[":newq"] = f["quantity"]
    if key_changed: cond += " AND allocatedQuantity = :zero"; vals[":zero"] = 0
    expr, n2, v2 = build_update(f, "remainingQuantity = :newrem - allocatedQuantity" if "quantity" in f else "")
    vals.update(v2)
    if "quantity" in f: vals[":newrem"] = f["quantity"]
    try:
        r = table("INVENTORY_TABLE").update_item(Key={"id": iid}, UpdateExpression=expr, ExpressionAttributeNames=n2,
            ExpressionAttributeValues=vals, ConditionExpression=cond, ReturnValues="ALL_NEW")
    except ClientError as e:
        if e.response["Error"]["Code"] == "ConditionalCheckFailedException":
            raise ApiError(409, "Stock was allocated while you were editing. Please refresh and try again.")
        raise
    return 200, inv_view(r["Attributes"])

lambda_handler = make_handler({("GET", "/inventory"): list_items, ("POST", "/inventory"): create,
                               ("GET", "/inventory/{id}"): get_one, ("PATCH", "/inventory/{id}"): update})
