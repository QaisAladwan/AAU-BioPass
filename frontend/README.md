# AAU-BioPass

Use Node.js 22.12+ or 24 and npm. Open this folder in VS Code.

    npm ci
    npm run dev

Open http://localhost:5173. Start FastAPI separately on http://127.0.0.1:8000.
For another API address, set VITE_API_BASE_URL in .env.local and restart Vite.
The API must allow the frontend origin and credentials. Never put secrets in client variables.

## Code walkthrough

- src/main.tsx mounts React. src/App.tsx maps URLs to pages with Wouter.
- src/components/app-shell.tsx provides navigation and layout.
- src/pages/dashboard.tsx loads dashboard counts.
- src/pages/users.tsx handles the user list and creation form.
- src/pages/operations.tsx contains service pages. Search for AuthenticationPage and its submit handler.
- src/lib/api.ts sends requests. Follow authenticate to POST /authenticate. The server makes the decision.
- src/index.css defines global styles and theme variables.

## Checks

    npm run typecheck
    npm run build
    npm run preview

The production bundle is written to dist. Use synthetic data for demonstrations.
