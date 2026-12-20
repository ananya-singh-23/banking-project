# Northstar Banking Project

Northstar is a full-stack banking application built with React, Vite, Tailwind CSS, Express, MongoDB/Mongoose, JWT, and Nodemailer Gmail OAuth2.

The application includes customer authentication, account management, account-to-account transfers, ledger and transaction views, system-user administration, and Gmail notifications.

> **Security notice:** Do not commit `.env` secrets or database credentials. The repository currently contains or has previously contained sensitive credentials in `.env`; rotate the MongoDB password, JWT secret, Google OAuth client secret, refresh token, and Gmail credentials before deployment, and move them to a secret manager or local untracked `.env`.

## Features

### Customer
- Register and sign in
- View profile information
- Create bank accounts
- View account balances
- Transfer funds to another account
- View account-related transactions
- View account-related ledger entries
- Permanently delete an eligible account
- Sign out

### System user
- View every active account
- Select any account as a funding destination
- Fund an account through the initial-funds transaction flow
- View system-wide transactions and ledger entries
- Delete eligible accounts from the system view

### Gmail notifications
- Debit alert for the sender/source account owner
- Credit alert for the recipient/destination account owner
- Test notification from the Gmail tab
- Registration and transaction email support

## Technology

| Area | Technology |
| --- | --- |
| Frontend | React 19, Vite 8, Tailwind CSS 4 |
| Frontend icons | Lucide React |
| Backend | Node.js, Express 5 |
| Database | MongoDB with Mongoose |
| Authentication | JWT, HTTP cookies, bearer token, password hashing |
| Email | Nodemailer + Gmail OAuth2 |
| Development runner | Concurrently and Nodemon |

## Project structure

```text
banking-project/
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   ├── vite.config.js
│   └── package.json
├── src/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── app.js
│   └── config/
├── server.js
├── package.json
└── README.md
```

## Prerequisites

- Node.js 18 or newer
- npm
- MongoDB database
- MongoDB deployment supporting sessions and transactions for transfer operations
- Google OAuth2 credentials and Gmail refresh token, for email delivery

MongoDB transactions usually require an appropriate replica set or supported managed MongoDB deployment.

## Installation

Install root/backend dependencies:

```bash
npm install
```

Install frontend dependencies:

```bash
cd frontend
npm install
cd ..
```

## Environment configuration

Create or update `.env` in the repository root:

```env
JWT_SECRET=replace-with-a-long-random-secret
MONGO_URI=mongodb://127.0.0.1:27017/bankingproject

EMAIL_USER=sender@gmail.com
CLIENT_ID=google-oauth-client-id
CLIENT_SECRET=google-oauth-client-secret
REFRESH_TOKEN=google-oasis-refresh-token
```

Recommended variable names:

- `JWT_SECRET`: signs and verifies authentication JWTs.
- `MONGO_URI`: MongoDB connection string.
- `EMAIL_USER`: Gmail address used by Nodemailer.
- `CLIENT_ID`: Google OAuth2 client ID.
- `CLIENT_SECRET`: Google OAuth2 client secret.
- `REFRESH_TOKEN`: Gmail OAuth2 refresh token.

Do not use the credentials currently in a checked-out or shared `.env` in deployed environments. Revoke and rotate exposed values.

## Running the project

### Development

Runs Express and Vite together:

```bash
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:3000`
- Vite proxies `/api` requests to the backend.

### Production-style local run

Builds the frontend and serves it through Express:

```bash
npm start
```

Open `http://localhost:3000`.

The Express app serves `frontend/dist` if it exists and sends `index.html` for non-API routes.

## Deployment

The application is configured for deployment as a single Vercel project, with the React frontend and Express API served from the same domain. This avoids separate frontend/backend origins and CORS configuration.

### Deploy with Vercel

1. Push the repository to GitHub, GitLab, or Bitbucket.
2. Import the repository in Vercel.
3. Add the required environment variables in the Vercel project settings.
4. Deploy the project.

The repository includes [vercel.json](vercel.json), which builds the Vite frontend and configures `/api/*` requests for the Express API function. The Express API entry point is [api/index.js](api/index.js).

Recommended Vercel environment variables:

```env
JWT_SECRET=replace-with-a-long-random-secret
MONGO_URI=mongodb-deployment-connection-string

EMAIL_USER=sender@gmail.com
CLIENT_ID=google-oauth-client-id
CLIENT_SECRET=google-oauth-client-secret
REFRESH_TOKEN=google-oauth-refresh-token
```

If Gmail is not required for the initial deployment, the email variables may be omitted if the application code does not require them at startup. MongoDB and JWT configuration are required.

### Vercel configuration

- Framework Preset: Other
- Build Command: `npm run build:frontend`
- Output Directory: `frontend/dist`
- Install Command: `npm install`

These settings correspond to [vercel.json](vercel.json). Vercel should also detect [api/index.js](api/index.js) as the serverless API entry point.

After deployment, verify:

- Frontend routes and `/api/*` requests
- MongoDB connectivity
- JWT authentication
- Gmail delivery, if configured

For subsequent deployments, push changes to the connected Git branch or redeploy from the Vercel dashboard.

Do not put secrets in `vercel.json`, commit them to the repository, or expose `VITE_*` variables unless they are intentionally public.

## API overview

Send protected requests with:

```text
Authorization: Bearer <jwt>
```

The auth middleware also accepts the `token` cookie.

### Authentication

| Method | Route | Access | Description |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | Register a user |
| POST | `/api/auth/login` | Public | Log in and receive a JWT |
| POST | `/api/auth/logout` | Authenticated | Blacklist the current token |

Example registration:

```json
{
  "Name": "Example User",
  "email": "user@example.com",
  "password": "minimum-six-chars"
}
```

Example login:

```json
{
  "email": "user@example.com",
  "password": "minimum-six-chars"
}
```

### Accounts

| Method | Route | Access | Description |
| --- | --- | --- | --- |
| POST | `/api/accounts` | Authenticated | Create an account |
| GET | `/api/accounts` | Authenticated | List accounts owned by the user |
| GET | `/api/accounts/balance/:id` | Authenticated | Get an owned account balance |
| DELETE | `/api/accounts/:id` | Authenticated | Permanently delete an eligible owned account |
| GET | `/api/accounts/system/all` | System user | List all accounts |
| DELETE | `/api/accounts/system/:id` | System user | Permanently delete an eligible account |

An account can only be permanently deleted if:

- Its balance is zero.
- It has no ledger entries.
- It has no transaction references.

This code is intentionally restrictive because an account with financial history cannot be safely removed without damaging audit integrity. Accounts with history should be closed instead of hard-deleted in a production banking system.

### Transactions

| Method | Route | Access | Description |
| --- | --- | --- | --- |
| POST | `/api/transactions` | Authenticated | Complete an account transfer |
| GET | `/api/transactions` | Authenticated | List relevant transactions |
| GET | `/api/transactions/ledger` | Authenticated | List relevant ledger entries |
| POST | `/api/transactions/email/test` | Authenticated | Send a test Gmail notification |
| POST | `/api/transactions/system/initial_funds` | System user | Fund a destination account |

Example regular transfer:

```json
{
  "fromAccount": "<source-account-id>",
  "toAccount": "<destination-account-id>",
  "amount": 100,
  "idempotencyKey": "<unique-string>"
}
```

Example system initial-funds request:

```json
{
  "toAccount": "<destination-account-id>",
  "amount": 100,
  "idempotencyKey": "<unique-string>"
}
```

## Ledger and transaction behavior

A regular successful transfer creates:

1. One transaction record in `pending`, then `completed`.
2. A debit ledger entry for the source account.
3. A credit ledger entry for the destination account.

The frontend groups ledger entries by transaction so activity is presented as one ledger row per transaction. The frontend also refreshes transactions and ledger data after submission and provides Refresh buttons.

The same ledger model is used to calculate account balances:

```text
balance = total credits - total debits
```

## Frontend tabs

- **Overview:** balances, account creation, transfer action, and owned accounts.
- **Profile:** name, email, customer ID, and account type.
- **Transactions:** account activity with source/destination account names.
- **Ledger:** debit/credit entries with account names and counterpart information.
- **Gmail:** notification address and test notification action.
- **System admin:** system-user-only account directory and funding action.

The transfer popup closes immediately after submission is initiated. If the request fails, the error is shown in the dashboard notice.

## Gmail setup

The backend uses Gmail OAuth2 through Nodemailer:

- `EMAIL_USER`
- `CLIENT_ID`
- `CLIENT_SECRET`
- `REFRESH_TOKEN`

Google OAuth and Gmail API configuration must authorize the sender account and provide a valid refresh token. If email configuration is invalid, email functions log/send failures and can return an email-specific error for test notifications.

Gmail API/OAuth application status, scopes, refresh-token validity, and Google account security settings can affect delivery.

## System-user setup

System-user status is stored on the user model and is not normally selectable during public registration.

The initial-funds controller expects a system account linked to the authenticated system user and marked as `systemuser: true` in the account model.

Creating system users/accounts is an administrative/database operation in the current implementation; there is no public system-user provisioning endpoint.

## Build and lint

Frontend build:

```bash
npm run build:frontend
```

Frontend lint:

```bash
npm --prefix frontend run lint
```

## Important implementation notes

- Transactions require MongoDB session/transaction support.
- Idempotency keys should be unique.
- JWTs are 3-day tokens in the current auth controller.
- Logout adds the token to a blacklist collection.
- Ledger entries are designed to be immutable.
- Account hard deletion is blocked if financial history exists.
- The frontend stores the JWT and user in `localStorage`.
- For deployed production use, configure secure/HTTP-only cookies or a hardened token-storage strategy and use HTTPS.

## Known limitations

- No dedicated API tests or frontend test suite is currently configured.
- Email sender/recipient delivery depends on valid Gmail OAuth credentials.
- Physical account deletion is limited to accounts with no ledger or transaction history.
- System-user provisioning is not exposed through a UI/API.
- MongoDB, JWT, and OAuth secrets must be rotated and externalized before deployment.
- Error handling may need further standardization for large production workloads.

## License

No license is currently specified for this project.
