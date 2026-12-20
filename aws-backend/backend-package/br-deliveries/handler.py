from botocore.exceptions import ClientError
from common import *

PICKUP_STATUS = {"Items Collected": "Collected", "In Transit": "In Transit",
                 "Delivered": "Delivered", "Receipt Confirmed": "Receipt Confirmed"}

def get_delivery(did):
    d = table("DELIVERIES_TABLE").get_item(Key={"id": did}).get("Item")
    if not d: raise ApiError(404, "Delivery not found.")
    return d

def my(event):
    uid, role = require(event, "volunteer", "shelter")
    items = query_all(table("DELIVERIES_TABLE"), "volunteerId-index" if role == "volunteer" else "shelterId-index",
                      "volunteerId" if role == "volunteer" else "shelterId", uid)
    items.sort(key=lambda d: d["timeline"][0]["timestamp"], reverse=True)
    return 200, items

def eta(stage):
    return {"Items Collected": "Today, picked up", "In Transit": "Today, arriving soon",
            "Delivered": "Delivered " + datetime.now(IST).strftime("%d %b")}[stage]

def set_stage(event):
    uid, _ = require(event, "volunteer"); did = path_id(event); b = body(event)
    stage = b.get("stage"); d = get_delivery(did)
    if d["volunteerId"] != uid: raise ApiError(403, "You are not the assigned volunteer.")
    if stage == "Receipt Confirmed": raise ApiError(403, "Only the shelter can confirm receipt.")
    if stage not in ("Items Collected", "In Transit", "Delivered"): raise ApiError(400, "Invalid delivery stage.")
    cur, new = STAGES.index(d["currentStage"]), STAGES.index(stage)
    if new <= cur: raise ApiError(409, "This delivery is already at or past that stage.")
    if new > cur + 1: raise ApiError(400, f"Delivery must move to {STAGES[cur + 1]} first.")
    entry = {"stage": stage, "timestamp": now_ts(), "actor": d["volunteerName"],
             "note": (b.get("note") or "").strip() or f"Marked as {stage}"}
    msg = "This delivery was updated by someone else. Please refresh."
    try:
        client.transact_write_items(TransactItems=[
          {"Update": {"TableName": os.environ["DELIVERIES_TABLE"], "Key": {"id": did},
            "UpdateExpression": f"SET currentStage = :n, estimatedArrival = :e, timeline[{new}] = :t",
            "ConditionExpression": "currentStage = :p AND volunteerId = :me",
            "ExpressionAttributeValues": {":n": stage, ":e": eta(stage), ":t": entry, ":p": d["currentStage"], ":me": uid}}},
          {"Update": {"TableName": os.environ["PICKUPS_TABLE"], "Key": {"id": d["pickupId"]},
            "UpdateExpression": "SET #s = :s", "ExpressionAttributeNames": {"#s": "status"},
            "ExpressionAttributeValues": {":s": PICKUP_STATUS[stage]}}}])
    except ClientError as e: tx_conflict(e, msg)
    return 200, get_delivery(did)

def confirm(event):
    uid, _ = require(event, "shelter"); did = path_id(event); d = get_delivery(did)
    if d["shelterId"] != uid: raise ApiError(403, "This delivery is for another shelter.")
    if d["currentStage"] == "Receipt Confirmed": raise ApiError(409, "Receipt for this delivery has already been confirmed.")
    if d["currentStage"] != "Delivered": raise ApiError(409, "The delivery must be at stage Delivered first.")
    p = profile(uid); who = p.get("organizationName") or p["fullName"]; notes = (body(event).get("notes") or "").strip()
    entry = {"stage": "Receipt Confirmed", "timestamp": now_ts(), "actor": who, "note": notes or "Receipt confirmed"}
    try:
        client.transact_write_items(TransactItems=[
          {"Update": {"TableName": os.environ["DELIVERIES_TABLE"], "Key": {"id": did},
            "UpdateExpression": "SET currentStage = :n, timeline[4] = :t, receiptConfirmedBy = :by, receiptConfirmedAt = :at, receiptNotes = :rn",
            "ConditionExpression": "currentStage = :p AND shelterId = :me",
            "ExpressionAttributeValues": {":n": "Receipt Confirmed", ":t": entry, ":by": who, ":at": entry["timestamp"],
                                          ":rn": notes, ":p": "Delivered", ":me": uid}}},
          {"Update": {"TableName": os.environ["PICKUPS_TABLE"], "Key": {"id": d["pickupId"]},
            "UpdateExpression": "SET #s = :s", "ExpressionAttributeNames": {"#s": "status"},
            "ExpressionAttributeValues": {":s": "Receipt Confirmed"}}}])
    except ClientError as e: tx_conflict(e, "Receipt for this delivery has already been confirmed.")
    return 200, get_delivery(did)

lambda_handler = make_handler({("GET", "/deliveries/my"): my, ("PATCH", "/deliveries/{id}/status"): set_stage,
                               ("POST", "/deliveries/{id}/confirm-receipt"): confirm})
