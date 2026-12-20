from botocore.exceptions import ClientError
from common import *

def suggestions(event):
    uid, _ = require(event, "collection_centre"); me = profile(uid)
    cname = me.get("organizationName") or me["fullName"]
    stock = [i for i in query_all(table("INVENTORY_TABLE"), "centreId-index", "centreId", uid)]
    reqs = [r for r in scan_all(table("REQUESTS_TABLE")) if int(r["remainingQuantity"]) > 0]
    reqs.sort(key=lambda r: (URGENCIES.index(r["urgency"]), r["requiredDate"]))
    out, unmatched = [], []
    for r in reqs:
        rem = int(r["remainingQuantity"])
        match = sorted([s for s in stock if s["itemKey"] == r["itemKey"] and int(s["remainingQuantity"]) > 0],
                       key=lambda s: -int(s["remainingQuantity"]))
        if match:
            s = match[0]; avail = int(s["remainingQuantity"]); q = min(rem, avail)
            out.append({"id": f"SUG-{r['id']}-{s['id']}", "requestId": r["id"], "shelterId": r["shelterId"],
                "shelterName": r["shelterName"], "itemKey": r["itemKey"], "itemName": r["itemName"],
                "category": r["category"], "unit": r["unit"], "quantityRequired": int(r["quantityRequired"]),
                "quantityAlreadyAllocated": int(r["quantityAllocated"]), "remainingShelterNeed": rem,
                "urgency": r["urgency"], "sourceInventoryId": s["id"], "sourceCentreName": cname,
                "availableMatchingStock": avail, "suggestedAllocation": q,
                "remainingCentreInventory": avail - q, "matchScoreNote": "Exact item and unit match"})
        else:
            nm = r["itemKey"].split("::")[0]
            units = sorted({s["unit"] for s in stock if s["itemKey"].split("::")[0] == nm and s["itemKey"] != r["itemKey"]})
            n = {"requestId": r["id"], "shelterName": r["shelterName"], "itemName": r["itemName"],
                 "category": r["category"], "remainingShelterNeed": rem, "unit": r["unit"], "urgency": r["urgency"],
                 "reason": "unit_mismatch" if units else "no_matching_item"}
            if units: n["conflictingUnits"] = units
            unmatched.append(n)
    return 200, {"suggestions": out, "unmatched": unmatched}

def allocate(event):
    uid, _ = require(event, "collection_centre"); b = body(event)
    qty = whole(b.get("quantity"), "Quantity")
    rid, iid = text(b, "requestId", True, "requestId"), text(b, "inventoryId", True, "inventoryId")
    inv = table("INVENTORY_TABLE").get_item(Key={"id": iid}).get("Item")
    req = table("REQUESTS_TABLE").get_item(Key={"id": rid}).get("Item")
    if not inv or not req: raise ApiError(404, "Request or inventory batch not found.")
    if inv["centreId"] != uid: raise ApiError(403, "This inventory batch belongs to another centre.")
    key = inv["itemKey"]
    if req["itemKey"] != key or (b.get("itemKey") and b["itemKey"] != key):
        raise ApiError(409, "Item or unit mismatch between the request and the inventory batch.")
    centre = profile(uid); pid = new_id("PKP")
    pk = {"id": pid, "inventoryId": iid, "requestId": rid, "collectionCentreId": uid,
          "collectionCentreName": inv["centreName"], "collectionAddress": centre["location"],
          "shelterId": req["shelterId"], "shelterName": req["shelterName"], "shelterAddress": req["location"],
          "location": f"{centre['location'].split(',')[0].strip()} → {req['location'].split(',')[0].strip()}",
          "itemKey": key, "itemName": req["itemName"], "unit": req["unit"], "category": req["category"],
          "quantity": qty, "urgency": req["urgency"], "pickupDeadline": req["requiredDate"] + "T18:00:00",
          "status": "Available", "estimatedDistanceKm": 3 + (sum(map(ord, pid)) % 12)}
    for f in ("size", "notes"):
        if req.get(f): pk[f] = req[f]
    msg = "Available stock changed. Please refresh allocations."
    try:
        client.transact_write_items(TransactItems=[
          {"Update": {"TableName": os.environ["INVENTORY_TABLE"], "Key": {"id": iid},
            "UpdateExpression": "SET allocatedQuantity = allocatedQuantity + :q, remainingQuantity = remainingQuantity - :q",
            "ConditionExpression": "remainingQuantity >= :q AND itemKey = :k AND centreId = :me",
            "ExpressionAttributeValues": {":q": qty, ":k": key, ":me": uid}}},
          {"Update": {"TableName": os.environ["REQUESTS_TABLE"], "Key": {"id": rid},
            "UpdateExpression": "SET quantityAllocated = quantityAllocated + :q, remainingQuantity = remainingQuantity - :q",
            "ConditionExpression": "remainingQuantity >= :q AND itemKey = :k",
            "ExpressionAttributeValues": {":q": qty, ":k": key}}},
          {"Put": {"TableName": os.environ["PICKUPS_TABLE"], "Item": pk,
            "ConditionExpression": "attribute_not_exists(id)"}}])
    except ClientError as e: tx_conflict(e, msg)
    return 201, {"message": "Allocation created", "pickup": pk}

lambda_handler = make_handler({("GET", "/allocations/suggestions"): suggestions, ("POST", "/allocations"): allocate})
