# Blanket Run

Winter donation coordination platform connecting collection centres, shelters and volunteers.
React + Vite + TypeScript frontend. It can run on built-in demo data, or against the AWS backend
(Cognito + API Gateway + Lambda + DynamoDB) described in the deployment guide.

## Run locally (demo mode, no AWS needed)

```bash
npm install
npm run dev
```

Open the address it prints (this project uses http://localhost:3000). On the login page, use the demo
role buttons. The page shows a **Demo Mode** badge.

## Run against the AWS backend

1. Deploy the backend first (see the deployment guide, Parts 0 to B, and the `aws-backend/` folder).
2. Copy `.env.example` to `.env.local` and set:
   ```
   VITE_API_BASE_URL="https://YOUR-API-ID.execute-api.ap-south-1.amazonaws.com/prod"
   VITE_AUTH_MODE="cognito"
   VITE_DATA_MODE="api"
   ```
3. `npm run dev` (restart it after every change to `.env.local`). The badge should read **Connected to AWS**.

See `INTEGRATION_NOTES.md` for how the frontend and backend fit together, and `AWS_INTEGRATION.md` for the API table.
`.env.local` is git-ignored: never commit it.

## Checks

```bash
npm run lint        # TypeScript type-check
npm run build       # production build into dist/
```
