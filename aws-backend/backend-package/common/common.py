import os, json, re, uuid, logging
from decimal import Decimal
from datetime import datetime, timezone, timedelta
import boto3
from boto3.dynamodb.conditions import Key

log = logging.getLogger(); log.setLevel(logging.INFO)
ddb = boto3.resource("dynamodb", region_name="ap-south-1")  # tables are in ap-south-1 (Mumbai)
client = ddb.meta.client            # used for TransactWriteItems
IST = timezone(timedelta(hours=5, minutes=30))

ROLES = ["collection_centre", "shelter", "volunteer"]
CATEGORIES = ["Winter Clothing", "Bedding", "Food Essentials", "Hygiene Essentials", "Daily Essentials", "Other"]
URGENCIES = ["Critical", "High", "Medium", "Normal"]
STAGES = ["Pickup Claimed", "Items Collected", "In Transit", "Delivered", "Receipt Confirmed"]
NO_SINGULAR = {"socks", "gloves", "shoes", "clothes", "pants", "trousers", "pulses", "products", "essentials", "items"}

def table(env_name): return ddb.Table(os.environ[env_name])

class ApiError(Exception):
    def __init__(self, status, message): self.status, self.message = status, message

def _enc(o):
    if isinstance(o, Decimal): return int(o) if o == o.to_integral_value() else float(o)
    raise TypeError

def resp(status, body):
    return {"statusCode": status,
            "headers": {"Content-Type": "application/json",
                        "Access-Control-Allow-Origin": os.environ.get("ALLOWED_ORIGIN", "*"),
                        "Access-Control-Allow-Headers": "Content-Type,Authorization",
                        "Access-Control-Allow-Methods": "GET,POST,PATCH,OPTIONS"},
            "body": json.dumps(body, default=_enc)}

def make_handler(routes):
    def handler(event, context):
        try:
            m = event["httpMethod"]
            if m == "OPTIONS": return resp(200, {})
            fn = routes.get((m, event["resource"]))
            if not fn: raise ApiError(404, "Route not found.")
            return resp(*fn(event))
        except ApiError as e:
            return resp(e.status, {"message": e.message})
        except Exception:
            log.exception("Unhandled error")
            return resp(500, {"message": "Something went wrong. Please try again."})
    return handler

# ---------- identity ----------
def caller(event):
    c = (event.get("requestContext", {}).get("authorizer") or {}).get("claims") or {}
    if not c.get("sub"): raise ApiError(401, "Please sign in again.")
    return c["sub"], c.get("custom:role")

def require(event, *roles):
    sub, role = caller(event)
    if role not in roles: raise ApiError(403, "Your role cannot do this.")
    return sub, role

def profile(uid):
    p = table("USERS_TABLE").get_item(Key={"userId": uid}).get("Item")
    if not p: raise ApiError(401, "Account profile not found.")
    return p

def path_id(event): return (event.get("pathParameters") or {}).get("id")

def body(event):
    try: b = json.loads(event.get("body") or "{}")
    except ValueError: raise ApiError(400, "Request body must be valid JSON.")
    if not isinstance(b, dict): raise ApiError(400, "Request body must be a JSON object.")
    return b

# ---------- helpers ----------
def new_id(prefix): return f"{prefix}-{uuid.uuid4().hex[:6].upper()}"
def today(): return datetime.now(IST).strftime("%Y-%m-%d")
def now_ts(): return datetime.now(IST).strftime("%Y-%m-%d %H:%M")

def norm_unit(u): return re.sub(r"\s+", " ", str(u).strip().lower())
def norm_name(n):
    c = re.sub(r"\s+", " ", str(n).strip().lower())
    if not c: return ""
    w = c.split(" "); l = w[-1]
    if len(l) > 3 and l.endswith("s") and not l.endswith("ss") and l not in NO_SINGULAR: w[-1] = l[:-1]
    return " ".join(w)
def item_key(name, unit): return f"{norm_name(name)}::{norm_unit(unit)}"

def whole(v, field):
    if isinstance(v, bool): raise ApiError(400, f"{field} must be a whole number above 0.")
    try:
        f = float(v)
        if f != int(f) or int(f) <= 0: raise ValueError
        return int(f)
    except (ValueError, TypeError): raise ApiError(400, f"{field} must be a whole number above 0.")

def text(b, f, required=False, label=None):
    v = b.get(f)
    if v is None or str(v).strip() == "":
        if required: raise ApiError(400, f"{label or f} is required.")
        return None
    return str(v).strip()

def choice(v, allowed, label):
    if v not in allowed: raise ApiError(400, f"Unknown {label}.")
    return v

def date_ok(v, label):
    try: datetime.strptime(v, "%Y-%m-%d")
    except (ValueError, TypeError): raise ApiError(400, f"{label} must be YYYY-MM-DD.")
    return v

def build_update(fields, extra_set=""):
    names, vals, parts = {}, {}, []
    for i, (k, v) in enumerate(fields.items()):
        names[f"#f{i}"] = k; vals[f":v{i}"] = v; parts.append(f"#f{i} = :v{i}")
    expr = "SET " + ", ".join(parts + ([extra_set] if extra_set else []))
    return expr, names, vals

def scan_all(tbl, **kw):
    out, r = [], tbl.scan(**kw); out += r["Items"]
    while "LastEvaluatedKey" in r:
        r = tbl.scan(ExclusiveStartKey=r["LastEvaluatedKey"], **kw); out += r["Items"]
    return out

def query_all(tbl, index, name, value):
    kw = dict(IndexName=index, KeyConditionExpression=Key(name).eq(value))
    out, r = [], tbl.query(**kw); out += r["Items"]
    while "LastEvaluatedKey" in r:
        r = tbl.query(ExclusiveStartKey=r["LastEvaluatedKey"], **kw); out += r["Items"]
    return out

def inv_view(i):
    a, q = int(i.get("allocatedQuantity", 0)), int(i["quantity"])
    i["status"] = "Available" if a == 0 else ("Fully Allocated" if a >= q else "Partially Allocated")
    return i

def req_view(r):
    a, rem = int(r.get("quantityAllocated", 0)), int(r["remainingQuantity"])
    r["fulfilmentStatus"] = "Pending" if a == 0 else ("Fulfilled" if rem == 0 else "Partially Fulfilled")
    return r

def tx_conflict(e, msg):
    if e.response["Error"]["Code"] == "TransactionCanceledException": raise ApiError(409, msg)
    raise e
