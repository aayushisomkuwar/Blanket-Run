#!/bin/bash
# usage: export POOL_ID=... CLIENT_ID=... ; bash apigw.sh
set -e
export AWS_RETRY_MODE=adaptive AWS_MAX_ATTEMPTS=10
R=ap-south-1; ACC=$(aws sts get-caller-identity --query Account --output text)
POOL_ARN=arn:aws:cognito-idp:$R:$ACC:userpool/$POOL_ID

echo "1/5 Cognito hardening (role can only be set by the server)"
aws iam put-role-policy --role-name br-auth-role --policy-name br-auth-cognito --policy-document \
 "{\"Version\":\"2012-10-17\",\"Statement\":[{\"Effect\":\"Allow\",\"Action\":[\"cognito-idp:AdminCreateUser\",\"cognito-idp:AdminSetUserPassword\",\"cognito-idp:AdminDeleteUser\"],\"Resource\":\"$POOL_ARN\"}]}"
aws cognito-idp update-user-pool-client \
  --user-pool-id "$POOL_ID" \
  --client-id "$CLIENT_ID" \
  --explicit-auth-flows ALLOW_REFRESH_TOKEN_AUTH ALLOW_USER_AUTH ALLOW_USER_SRP_AUTH ALLOW_USER_PASSWORD_AUTH \
  --allowed-o-auth-flows code \
  --allowed-o-auth-flows-user-pool-client \
  --callback-urls "http://localhost:3000/signup" \
  --logout-urls "http://localhost:3000/" \
  --allowed-o-auth-scopes email openid phone \
  --supported-identity-providers COGNITO \
  --token-validity-units AccessToken=minutes,IdToken=minutes,RefreshToken=days \
  --access-token-validity 60 \
  --id-token-validity 60 \
  --refresh-token-validity 5 \
  --auth-session-validity 3 \
  --prevent-user-existence-errors ENABLED \
  --enable-token-revocation \
  >/dev/null

echo "2/5 Creating API"
API=$(aws apigateway create-rest-api --name BlanketRunAPI --endpoint-configuration types=REGIONAL --query id --output text)
ROOT=$(aws apigateway get-resources --rest-api-id $API --query "items[0].id" --output text)
AUTH=$(aws apigateway create-authorizer --rest-api-id $API --name cognito --type COGNITO_USER_POOLS \
  --provider-arns $POOL_ARN --identity-source method.request.header.Authorization --query id --output text)

rid() {
  local parent=$ROOT cur="" id seg
  IFS='/' read -ra P <<< "${1#/}"
  for seg in "${P[@]}"; do
    cur="$cur/$seg"
    id=$(aws apigateway get-resources --rest-api-id $API --limit 500 --query "items[?path=='$cur'].id" --output text)
    if [ -z "$id" ] || [ "$id" = None ]; then
      id=$(aws apigateway create-resource --rest-api-id $API --parent-id $parent --path-part "$seg" --query id --output text)
    fi
    parent=$id
  done
  echo $id
}

method() { # METHOD path function [pub]
  local id; id=$(rid "$2")
  if [ "$4" = pub ]; then
    aws apigateway put-method --rest-api-id $API --resource-id $id --http-method $1 --authorization-type NONE >/dev/null
  else
    aws apigateway put-method --rest-api-id $API --resource-id $id --http-method $1 --authorization-type COGNITO_USER_POOLS --authorizer-id $AUTH >/dev/null
  fi
  aws apigateway put-integration --rest-api-id $API --resource-id $id --http-method $1 --type AWS_PROXY \
    --integration-http-method POST \
    --uri arn:aws:apigateway:$R:lambda:path/2015-03-31/functions/arn:aws:lambda:$R:$ACC:function:$3/invocations >/dev/null
  echo "  $1 $2 -> $3"
  if ! grep -q "^$2 " .opts 2>/dev/null; then   # one OPTIONS (CORS preflight) per resource
    echo "$2 $3" >> .opts
    aws apigateway put-method --rest-api-id $API --resource-id $id --http-method OPTIONS --authorization-type NONE >/dev/null
    aws apigateway put-integration --rest-api-id $API --resource-id $id --http-method OPTIONS --type AWS_PROXY \
      --integration-http-method POST \
      --uri arn:aws:apigateway:$R:lambda:path/2015-03-31/functions/arn:aws:lambda:$R:$ACC:function:$3/invocations >/dev/null
  fi
}

echo "3/5 Routes"
rm -f .opts
method POST /auth/signup br-auth pub
method POST /auth/login br-auth pub
method POST /auth/forgot-password br-auth pub
method GET  /inventory br-inventory
method POST /inventory br-inventory
method GET   '/inventory/{id}' br-inventory
method PATCH '/inventory/{id}' br-inventory
method GET   /shelters/requests br-requests
method POST  /shelters/requests br-requests
method PATCH '/shelters/requests/{id}' br-requests
method GET  /allocations/suggestions br-allocations
method POST /allocations br-allocations
method GET  /pickups br-pickups
method POST '/pickups/{id}/claim' br-pickups
method GET   /deliveries/my br-deliveries
method PATCH '/deliveries/{id}/status' br-deliveries
method POST  '/deliveries/{id}/confirm-receipt' br-deliveries
method GET /dashboard/stats br-dashboard
method GET /analytics/impact br-dashboard
method GET /notifications br-dashboard
rm -f .opts

echo "4/5 Lambda permissions + CORS on gateway errors"
for fn in br-auth br-inventory br-requests br-allocations br-pickups br-deliveries br-dashboard; do
  aws lambda add-permission --region $R --function-name $fn --statement-id apigw-$API --action lambda:InvokeFunction \
    --principal apigateway.amazonaws.com --source-arn "arn:aws:execute-api:$R:$ACC:$API/*/*/*" >/dev/null
done
cat > gw.json <<'J'
{"gatewayresponse.header.Access-Control-Allow-Origin":"'*'","gatewayresponse.header.Access-Control-Allow-Headers":"'Content-Type,Authorization'"}
J
for t in DEFAULT_4XX DEFAULT_5XX; do
  aws apigateway put-gateway-response --rest-api-id $API --response-type $t --response-parameters file://gw.json >/dev/null
done

echo "5/5 Deploying to stage prod"
aws apigateway create-deployment --rest-api-id $API --stage-name prod >/dev/null
URL="https://$API.execute-api.$R.amazonaws.com/prod"
echo $URL > api-url.txt
echo "DONE. Base URL: $URL"
