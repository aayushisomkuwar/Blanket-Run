import os, zipfile
os.makedirs("dist", exist_ok=True)
for fn in ["br-auth","br-inventory","br-requests","br-allocations","br-pickups","br-deliveries","br-dashboard"]:
    with zipfile.ZipFile(f"dist/{fn}.zip", "w", zipfile.ZIP_DEFLATED) as z:
        z.write(f"{fn}/handler.py", "handler.py"); z.write("common/common.py", "common.py")
    print("built", fn)
