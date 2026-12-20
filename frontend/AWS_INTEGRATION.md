# Blanket Run — AWS Backend Integration Guide

This frontend is structured so **Members 2, 3, and 4** can integrate **Amazon Cognito, API Gateway, AWS Lambda, DynamoDB, and Amplify Hosting** without modifying UI components.

## 1. Environment Variables (Public Frontend Only)

Configure these in `.env` or AWS Amplify Hosting environment variables:

```bash
VITE_API_BASE_URL=https://<api-id>.execute-api.<region>.amazonaws.com/prod
VITE_AUTH_MODE=cognito   # "mock" | "cognito"
VITE_DATA_MODE=api       # "mock" | "api"

# Optional public Cognito pool identifiers (never put client secrets or AWS keys here)
VITE_COGNITO_REGION=ap-south-1
VITE_COGNITO_USER_POOL_ID=
VITE_COGNITO_CLIENT_ID=
```

When `VITE_DATA_MODE=mock` (or `VITE_API_BASE_URL` is empty), the dashboard displays a visible **Demo Mode** badge and clearly notes that edits are saved locally only. Once connected, it switches to **Connected to AWS**.

## 2. Flexible Donation Item Schema (DynamoDB)

Blanket Run no longer restricts items to Blanket/Jacket. Every inventory batch and shelter request uses:

```json
{
  "itemKey": "hygiene kit::kits",
  "itemName": "Hygiene kits",
  "isCustomItem": false,
  "category": "Hygiene Essentials",
  "quantity": 18,
  "unit": "kits",
  "condition": "Sealed / Unopened",
  "description": "Soap, toothbrush, toothpaste, towel, sanitary essentials",
  "size": "optional",
  "expiryDate": "2027-06-30",
  "notes": "optional"
}
```

### Supported Categories
- `Winter Clothing` (Blankets, Jackets, Sweaters, Socks, Thermal wear, Gloves, Caps, Scarves)
- `Bedding` (Quilts, Bedsheets, Pillows, Mattresses)
- `Food Essentials` (Dry ration kits, Packaged food, Rice & pulses, Non-perishable snacks)
- `Hygiene Essentials` (Hygiene kits, Soap, Sanitary products, Towels)
- `Daily Essentials` (Footwear, Bags, Water bottles)
- `Other` (plus custom item entry allowed under **any** category)

### Strict Allocation Matching Rule
`itemKey` is formed as `${normalizedItemName}::${normalizedUnit}`.
Lambda / DynamoDB allocation logic **must** enforce `inventory.itemKey === request.itemKey` so incompatible units (e.g., `kg` vs `pieces`) or different items are **never** matched automatically.

## 3. API Endpoints (as implemented by the deployed Lambda functions)

All routes except `/auth/*` need `Authorization: Bearer <Cognito ID token>`. The frontend gets that token
from the `idToken` field returned by `POST /auth/login` and `POST /auth/signup` and keeps it in memory.

| Route | Who may call | Notes |
|---|---|---|
| `POST /auth/signup` | public | needs `fullName, email, password, role, location, contactNumber`; returns `{ user, idToken }` |
| `POST /auth/login` | public | returns `{ user, idToken }` |
| `POST /auth/forgot-password` | public | starts the Cognito reset; **no route exists to enter the code** |
| `GET/POST /inventory`, `GET/PATCH /inventory/{id}` | collection centre | owner and `itemKey` are set by the server |
| `GET/POST /shelters/requests`, `PATCH /shelters/requests/{id}` | shelter (centres may GET) | owner and `itemKey` are set by the server |
| `GET /allocations/suggestions` | collection centre | returns `{ suggestions, unmatched }` |
| `POST /allocations` | collection centre | `{ requestId, inventoryId, itemKey, quantity }`; creates a pickup |
| `GET /pickups` | all roles | volunteers see Available + their own |
| `POST /pickups/{id}/claim` | volunteer | atomic; **409** if someone else already claimed it |
| `GET /deliveries/my` | volunteer, shelter | |
| `PATCH /deliveries/{id}/status` | volunteer | `{ stage, note? }`, one stage at a time |
| `POST /deliveries/{id}/confirm-receipt` | shelter | `{ notes? }`, only from stage `Delivered` |
| `GET /dashboard/stats` | all roles | `{ dataSource: "aws", cards: [{ label, value, subtitle }] }` |
| `GET /analytics/impact` | all roles | |
| `GET /notifications` | all roles | currently always `[]` |

## 4. Security & Roles

- Verify Cognito JWTs and role claims in API Gateway Authorizer + Lambda.
- Auth tokens are kept strictly in memory (`registerAuthTokenProvider` in `src/services/api.ts`), never in `localStorage`. A page refresh therefore signs the user out, and a 401 from a protected call (expired token) signs them out automatically.
- Only shelter staff assigned to a delivery may confirm receipt.
- Only assigned volunteers may advance delivery stages (`Items Collected`, `In Transit`, `Delivered`).
