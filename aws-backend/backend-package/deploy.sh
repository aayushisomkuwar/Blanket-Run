#!/bin/bash
# usage: export POOL_ID=... CLIENT_ID=... ; bash deploy.sh
set -e
R=ap-south-1; ACC=$(aws sts get-caller-identity --query Account --output text)
py build.py
ENVV="Variables={USERS_TABLE=BR-Users,INVENTORY_TABLE=BR-Inventory,REQUESTS_TABLE=BR-Requests,PICKUPS_TABLE=BR-Pickups,DELIVERIES_TABLE=BR-Deliveries,POOL_ID=$POOL_ID,CLIENT_ID=$CLIENT_ID,ALLOWED_ORIGIN=*}"
for fn in br-auth br-inventory br-requests br-allocations br-pickups br-deliveries br-dashboard; do
  if aws lambda get-function --region $R --function-name $fn >/dev/null 2>&1; then
    aws lambda update-function-code --region $R --function-name $fn --zip-file fileb://dist/$fn.zip >/dev/null
    aws lambda wait function-updated --region $R --function-name $fn
    aws lambda update-function-configuration --region $R --function-name $fn --environment "$ENVV" >/dev/null
    echo "updated $fn"
  else
    aws lambda create-function --region $R --function-name $fn --runtime python3.12 \
      --handler handler.lambda_handler --role arn:aws:iam::$ACC:role/$fn-role \
      --zip-file fileb://dist/$fn.zip --timeout 15 --memory-size 256 --environment "$ENVV" >/dev/null
    echo "created $fn"
  fi
done
