# Claim Fraud Review

React + NestJS app for reviewing claim reports and duplicate attachment evidence.

## Project Structure

```text
.
├── backend/
│   ├── data/
│   │   ├── data.json
│   │   └── fraud_index.json
│   ├── src/
│   │   ├── app.controller.ts
│   │   ├── app.module.ts
│   │   ├── claims.service.ts
│   │   └── main.ts
│   ├── package.json
│   └── tsconfig.json
├── front/
│   ├── index.html
│   ├── package.json
│   ├── src/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── styles.css
│   └── vite.config.js
├── exact_duplicate_pairs_final_update.xlsx
└── README.md
```

## Backend API

```text
GET /api/claims
GET /api/claims/:claimId
GET /api/fraud-index
GET /api/fraud-index/:claimId
GET /api/summary
```

## Run Locally

Install Node.js first if `node --version` does not work.

Start the NestJS backend:

```bash
cd backend
npm install
npm run start:dev
```

Start the React frontend in a second terminal:

```bash
cd front
npm install
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`.
