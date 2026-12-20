import os, re, json, base64, boto3
from botocore.exceptions import ClientError
from common import *

cog = boto3.client("cognito-idp")
POOL, CLIENT = os.environ["POOL_ID"], os.environ["CLIENT_ID"]

def view(p):
    return {"id": p["userId"], "fullName": p["fullName"], "email": p["email"], "role": p["role"],
            "organizationName": p.get("organizationName"), "location": p["location"],
            "contactNumber": p["contactNumber"], "joinedDate": p["joinedDate"]}

def login_tokens(email, password):
    try:
        r = cog.initiate_auth(ClientId=CLIENT, AuthFlow="USER_PASSWORD_AUTH",
                              AuthParameters={"USERNAME": email, "PASSWORD": password})
    except ClientError as e:
        if e.response["Error"]["Code"] in ("NotAuthorizedException", "UserNotFoundException", "UserNotConfirmedException"):
            raise ApiError(401, "Incorrect email or password.")
        raise
    return r["AuthenticationResult"]["IdToken"]

def sub_of(token):
    p = token.split(".")[1]; p += "=" * (-len(p) % 4)
    return json.loads(base64.urlsafe_b64decode(p))["sub"]

def signup(event):
    b = body(event)
    full = text(b, "fullName", True, "Full name"); email = text(b, "email", True, "Email").lower()
    pw = b.get("password") or ""; role = b.get("role")
    loc = text(b, "location", True, "Location"); phone = text(b, "contactNumber", True, "Contact number")
    if role not in ROLES: raise ApiError(400, "Please choose a valid role.")
    if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", email): raise ApiError(400, "Enter a valid email address.")
    if len(pw) < 8 or not re.search("[A-Z]", pw) or not re.search("[a-z]", pw) or not re.search("[0-9]", pw):
        raise ApiError(400, "Password needs 8+ characters with upper case, lower case and a number.")
    try:
        r = cog.admin_create_user(UserPoolId=POOL, Username=email, MessageAction="SUPPRESS",
            UserAttributes=[{"Name": "email", "Value": email}, {"Name": "email_verified", "Value": "true"},
                            {"Name": "custom:role", "Value": role}])
    except ClientError as e:
        if e.response["Error"]["Code"] == "UsernameExistsException": raise ApiError(409, "This email is already registered.")
        raise
    try:
        cog.admin_set_user_password(UserPoolId=POOL, Username=email, Password=pw, Permanent=True)
    except ClientError as e:
        cog.admin_delete_user(UserPoolId=POOL, Username=email)
        if e.response["Error"]["Code"] == "InvalidPasswordException": raise ApiError(400, "Password is too weak.")
        raise
    uid = next(a["Value"] for a in r["User"]["Attributes"] if a["Name"] == "sub")
    item = {"userId": uid, "fullName": full, "email": email, "role": role,
            "location": loc, "contactNumber": phone, "joinedDate": today()}
    org = text(b, "organizationName")
    if org: item["organizationName"] = org
    table("USERS_TABLE").put_item(Item=item)
    return 201, {"user": view(item), "idToken": login_tokens(email, pw)}

def login(event):
    b = body(event)
    email = text(b, "email", True, "Email").lower(); pw = b.get("password")
    if not pw: raise ApiError(400, "Password is required.")
    token = login_tokens(email, pw)
    return 200, {"user": view(profile(sub_of(token))), "idToken": token}

def forgot(event):
    email = (body(event).get("email") or "").strip().lower()
    if email:
        try: cog.forgot_password(ClientId=CLIENT, Username=email)
        except ClientError: pass
    return 200, {"message": "If an account matches this email, a verification code has been sent."}

lambda_handler = make_handler({("POST", "/auth/signup"): signup, ("POST", "/auth/login"): login,
                               ("POST", "/auth/forgot-password"): forgot})
