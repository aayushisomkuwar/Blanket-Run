set -e
# Run first:  export POOL_ID=ap-south-1_XXXXXXXXX
R=ap-south-1        # Cognito + Lambda + API Gateway + DynamoDB region
ACC=$(aws sts get-caller-identity --query Account --output text)
T="arn:aws:dynamodb:$R:$ACC:table"
POOL_ARN="arn:aws:cognito-idp:$R:$ACC:userpool/$POOL_ID"

cat > trust.json <<EOT
{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"lambda.amazonaws.com"},"Action":"sts:AssumeRole"}]}
EOT

RW="dynamodb:GetItem,dynamodb:PutItem,dynamodb:UpdateItem,dynamodb:Query,dynamodb:Scan,dynamodb:ConditionCheckItem"
RWT="dynamodb:GetItem,dynamodb:PutItem,dynamodb:UpdateItem,dynamodb:Query,dynamodb:Scan,dynamodb:ConditionCheckItem,dynamodb:TransactWriteItems"
RO="dynamodb:GetItem,dynamodb:Query,dynamodb:Scan"

st() { # usage: st "actions,comma,separated" Table1 Table2 ...
  local a="$1"; shift; local res=""
  for t in "$@"; do res+="\"$T/$t\",\"$T/$t/index/*\","; done
  echo "{\"Effect\":\"Allow\",\"Action\":[$(echo "$a" | sed 's/[^,]*/"&"/g')],\"Resource\":[${res%,}]}"
}

mk() { # usage: mk fn-name "statement1,statement2"
  aws iam create-role --role-name "$1-role" --assume-role-policy-document file://trust.json >/dev/null
  aws iam attach-role-policy --role-name "$1-role" --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole
  aws iam put-role-policy --role-name "$1-role" --policy-name "$1-access" \
    --policy-document "{\"Version\":\"2012-10-17\",\"Statement\":[$2]}"
  echo "created $1-role"
}

COG="{\"Effect\":\"Allow\",\"Action\":[\"cognito-idp:AdminConfirmSignUp\",\"cognito-idp:AdminUpdateUserAttributes\"],\"Resource\":\"$POOL_ARN\"}"

mk br-auth        "$(st $RW BR-Users),$COG"
mk br-inventory   "$(st $RW BR-Inventory),$(st $RO BR-Users)"
mk br-requests    "$(st $RW BR-Requests),$(st $RO BR-Users)"
mk br-allocations "$(st $RWT BR-Inventory BR-Requests BR-Pickups),$(st $RO BR-Users)"
mk br-pickups     "$(st $RWT BR-Pickups BR-Deliveries),$(st $RO BR-Users)"
mk br-deliveries  "$(st $RWT BR-Deliveries BR-Pickups),$(st $RO BR-Users)"
mk br-dashboard   "$(st $RO BR-Users BR-Inventory BR-Requests BR-Pickups BR-Deliveries)"
