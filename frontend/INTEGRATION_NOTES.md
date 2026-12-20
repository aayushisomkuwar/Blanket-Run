# Blanket Run: frontend and AWS backend integration notes

## 1. What was already there, and what was missing

The frontend (React 19 + Vite + TypeScript + Tailwind, React Router, no Redux; state lives in React context
and per-page `useState`) had been built with the backend in mind. Every screen already talks to the backend
through one service file per topic in `src/services/`, and each service has a **mock** branch (demo data) and an
**API** branch. A global `VITE_AUTH_MODE` / `VITE_DATA_MODE` switch chooses between them.

| Area | Status before | What I did |
|---|---|---|
| Routes called by services | Matched the backend's 20 routes, but were labelled "provisional" | Verified each against the Lambda code and `apigw.sh`. No routes invented. |
| Login / signup / token | Worked; token kept in memory and sent as `Authorization: Bearer <idToken>` | Kept. Added automatic sign-out when the token expires (401). |
| Claim conflict (409) | Modal already showed the backend message and disabled the button | Kept. Clearer "Already claimed" heading and a **Close** button. |
| `ConfirmReceiptPage.tsx` | Listed every unconfirmed delivery, so shelters could press Confirm too early (backend answers 409) | Replaced with the supplied file, as the guide's Step 31 says (one-line filter change). |
| Dashboard statistics (`GET /dashboard/stats`) | Service function existed but **no page called it** | Added one quiet summary strip to the three overview pages. |
| Signup password rule | Only "8 characters"; backend needs upper + lower + number | Same rule now checked before submitting (real-auth mode only). |
| Request bodies | Sent `centreId`, `shelterId`, names and `itemKey` | Backend ignores them (it uses the signed-in user), so they are no longer sent. |
| Profile page | Said "saved to your account" | The backend has no such route, so the message now says changes last for this session only. |
| `.gitignore` | `.env*` already ignored | Added an explicit `.env.local` line, as the guide asks. |

## 2. How the frontend talks to the backend

1. **Sign in.** `LoginPage` calls `authService.login`, which POSTs to `/auth/login`. The backend checks the password
   with Cognito and returns `{ user, idToken }`. The `idToken` is held **in memory only** (never `localStorage`), so a
   page refresh signs you out. This is deliberate in the original design.
2. **Every other call** goes through `apiRequest` in `src/services/api.ts`. It adds `Authorization: Bearer <idToken>`.
   API Gateway's Cognito authorizer validates it and passes the user's id and `custom:role` to the Lambda, which decides
   what that role may do. The frontend's route guard is only for convenience; the backend is the real gate.
3. **Errors.** Status codes become `ApiError` objects with the backend's own message. A 401 on a protected call
   (for example the token expired after about an hour) signs the user out and shows "Your session has expired".
4. **Claiming a pickup.** `POST /pickups/{id}/claim` runs a DynamoDB transaction with the condition `status = Available`.
   If two volunteers press Claim together, one gets 200 and the other gets **409** "This pickup has already been claimed
   by another volunteer." The modal shows that, disables the button and reloads the list. **The backend was not touched.**
5. **Modes.** `VITE_DATA_MODE=mock` keeps everything local. `VITE_DATA_MODE=api` uses AWS. The badge says
   "Demo Mode" or "Connected to AWS". If the two modes do not match (for example `api` data with `mock` auth),
   a warning is printed in the browser console.

## 3. Environment variables (`.env.local`, never committed)

```
VITE_API_BASE_URL="https://YOUR-API-ID.execute-api.ap-south-1.amazonaws.com/prod"
VITE_AUTH_MODE="cognito"
VITE_DATA_MODE="api"
```
Use the Base URL from `api-url.txt` (ends in `/prod`). Restart `npm run dev` after any change. `VITE_COGNITO_*` are
optional and unused, because the backend handles Cognito for the browser. There are no AWS keys anywhere in the frontend.

## 4. Commands

```bash
cd frontend
npm install
npm run lint        # type-check
npm run dev         # http://localhost:3000   (the guide says 5173, but this project's script uses port 3000)
npm run build       # creates dist/ for Amplify
```
Optional logic check (needs Bun, https://bun.sh): `bun run verification/contract.test.ts`

## 5. Manual AWS steps still to do (you do these, following the PDF)

Steps 3 to 28 of the guide: AWS account and CLI, Cognito pool and client, five DynamoDB tables with their indexes,
`create-roles.sh`, `deploy.sh`, `apigw.sh` (run **once**), smoke tests, `e2e_test.py`. Then Part D (this frontend), and
`seed_demo.py` **after** `e2e_test.py`, never before. Nothing was created or deployed on your behalf.

## 6. What was tested, and what was not

**Done here:** the frontend's real service code (`src/services/*`) was run against a local stand-in server that I wrote
by reading the Lambda handlers (`verification/fake-backend.ts`). 52 checks pass: signup/login, wrong password,
Bearer header, role blocks (403), inventory add/edit, shelter request, allocation, **two volunteers claiming at the same
moment (exactly one wins, the other gets 409 and is not logged out)**, delivery stages in order, confirm receipt
(and a second confirm returns 409), dashboard stats, network failure. Demo mode was re-checked and still works.
A type-check shows no errors in the plain-TypeScript layers (services, config, types, mock) and no new error
kinds compared with the original project.

**Not done, and why:**
- `npm install`, a real `tsc` of the React components, and `vite build` were **not run**: package installs are switched
  off in this workspace. Please run `npm install && npm run lint && npm run build` and tell me about any error.
- Nothing was run against **real AWS**. The stand-in is not the real backend, so a pass here shows the frontend sends and
  reads what the Lambda code expects, not that your deployed stack works. Your `e2e_test.py` (Step 27) is the proof for the backend.
- The screens were not clicked through in a browser here.

## 7. Known gaps and notes

- **Forgot password:** the backend starts a Cognito reset, but there is no route to enter the emailed code, so a reset
  cannot be completed from the app. Backend change needed if you want it.
- **Profile edits** stay on the screen only (no backend route). **Notifications** are always empty (backend returns `[]`).
- **Refresh = sign out**, and the Cognito ID token lasts about one hour. No refresh-token logic exists in the backend.
- If a claim request times out and the volunteer retries, they can see "already claimed" even though their first try
  succeeded. Reloading My pickups shows the truth.
- `deploy.sh` sets `ALLOWED_ORIGIN=*`. Fine for the hackathon; restrict it to your site address for real use.
- Unused packages (`@google/genai`, `express`, `dotenv`, `tsx`) remain in `package.json`. I left them alone; the old README
  asked for a Gemini key that the app never uses.
- Amplify (Step 38) bakes the `VITE_` values in at `npm run build` time, so build with `.env.local` in place.
