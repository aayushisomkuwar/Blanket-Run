from botocore.exceptions import ClientError
from common import *
from boto3.dynamodb.conditions import Attr

def list_pickups(event):
    uid, role = require(event, *ROLES); t = table("PICKUPS_TABLE")
    if role == "collection_centre": items = scan_all(t, FilterExpression=Attr("collectionCentreId").eq(uid))
    elif role == "shelter": items = scan_all(t, FilterExpression=Attr("shelterId").eq(uid))
    else:
        items = query_all(t, "status-index", "status", "Available") + query_all(t, "claimedById-index", "claimedById", uid)
    items.sort(key=lambda p: p["pickupDeadline"])
    return 200, items

def claim(event):
    uid, _ = require(event, "volunteer"); pid = path_id(event)
    t = table("PICKUPS_TABLE"); pk = t.get_item(Key={"id": pid}).get("Item")
    if not pk: raise ApiError(404, "This pickup is no longer available.")
    taken = "This pickup has already been claimed by another volunteer."
    if pk["status"] != "Available": raise ApiError(409, taken)
    me = profile(uid); name = me["fullName"]; ts = now_ts()
    tl = [{"stage": s, "timestamp": None} for s in STAGES]
    tl[0] = {"stage": STAGES[0], "timestamp": ts, "actor": name, "note": f"Claimed assignment {pid}"}
    d = {"id": new_id("DEL"), "pickupId": pid, "collectionCentreName": pk["collectionCentreName"],
         "collectionAddress": pk["collectionAddress"], "shelterId": pk["shelterId"], "shelterName": pk["shelterName"],
         "shelterAddress": pk["shelterAddress"], "volunteerId": uid, "volunteerName": name,
         "volunteerPhone": me["contactNumber"], "itemKey": pk["itemKey"], "itemName": pk["itemName"],
         "unit": pk["unit"], "category": pk["category"], "quantity": pk["quantity"],
         "currentStage": STAGES[0], "estimatedArrival": "Pending pickup", "timeline": tl}
    if pk.get("size"): d["size"] = pk["size"]
    try:
        client.transact_write_items(TransactItems=[
          {"Update": {"TableName": os.environ["PICKUPS_TABLE"], "Key": {"id": pid},
            "UpdateExpression": "SET #s = :c, claimedById = :me, claimedByName = :n",
            "ConditionExpression": "attribute_exists(id) AND #s = :a",
            "ExpressionAttributeNames": {"#s": "status"},
            "ExpressionAttributeValues": {":c": "Claimed", ":me": uid, ":n": name, ":a": "Available"}}},
          {"Put": {"TableName": os.environ["DELIVERIES_TABLE"], "Item": d,
            "ConditionExpression": "attribute_not_exists(id)"}}])
    except ClientError as e: tx_conflict(e, taken)
    pk.update({"status": "Claimed", "claimedById": uid, "claimedByName": name})
    return 200, {"pickup": pk, "delivery": d}

lambda_handler = make_handler({("GET", "/pickups"): list_pickups, ("POST", "/pickups/{id}/claim"): claim})
