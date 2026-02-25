## Comparison App

A Node.js + Express + TypeScript application for managing and publishing featured player comparisons. It provides:
- An admin UI (EJS) to create and manage featured comparisons
- A public API to fetch the currently active featured comparison
- API documentation via Swagger UI

### Tech Stack
- **Runtime**: Node.js (ESM)
- **Language**: TypeScript
- **Web**: Express, EJS, express-ejs-layouts
- **Auth/Session**: express-session, connect-mongo, bcrypt, flash messages
- **DB**: MongoDB with Mongoose
- **API Docs**: swagger-jsdoc, swagger-ui-express
- **HTTP**: axios, cors

## Requirements
- **Node.js**: v20+ (recommended). Tested with v24.5.0
- **MongoDB**: Local or Atlas cluster
- **RapidAPI** credentials for NBA API (used for player search)

## Getting Started

### 1) Clone and install
```bash
git clone <repo-url>
cd comparison-app
npm install
```

### 2) Environment variables
Copy the example file and fill in your values:
```bash
cp env.example .env
```
Required variables:
- **PORT**: Port the server will listen on (e.g. 7070)
- **MONGODB_CONNECTION_URL**: MongoDB connection string
- **SESSION_SECRET**: Random string used to sign the session cookie
- **APP_NAME**: Cookie name for the session (e.g. comparison-app.sid)
- **APP_BASE_URL**: Base URL for your app (e.g. http://localhost:7070)
- **VITE_API_KEY**: RapidAPI key
- **VITE_API_KEY_HOST**: RapidAPI host (e.g. api-nba-v1.p.rapidapi.com)
- **VITE_API_BASE_URL**: RapidAPI base URL (e.g. https://api-nba-v1.p.rapidapi.com/)

Notes:
- `.env` is already ignored by Git.
- The database connector reads `MONGODB_CONNECTION_URL`. Always set this explicitly. Avoid relying on any fallback in code.

### 3) Run the app
```bash
npm start
```
- Server: `http://localhost:<PORT>`
- Admin UI: `http://localhost:<PORT>/admin/login`
- Swagger UI: `http://localhost:<PORT>/api-docs`

If you encounter issues running `.ts` files directly with Node, try one of these alternatives:
```bash
# Option A: ts-node (ESM)
npx ts-node ./bin/www

# Option B: Node with ts-node loader
node --loader ts-node/esm ./bin/www
```

## Admin authentication
There is no built-in seeding. Create an admin user manually in your database.

Generate a bcrypt hash for your password:
```bash
node -e "import('bcrypt').then(async m => { const h = await m.default.hash('password123', 10); console.log(h); process.exit(0); })"
```
Insert a user (using `mongosh`):
```javascript
use <your-database-name>
db.users.insertOne({
  name: 'Admin User',
  email: 'admin@example.com',
  mobile: '1234567890',
  password: '<paste-bcrypt-hash-here>',
  role: 'admin',
  is_active: true,
  createdAt: new Date(),
  updatedAt: new Date()
})
```
Login at `GET /admin/login` with the email and password you set above.

## API
Base URL for API routes is `/api`.

- `GET /api/featured-comparisons`
  - Returns the currently active featured comparison
  - 200 example response:
```json
{
  "status": true,
  "message": "Active featured comparison fetched successfully",
  "data": {
    "_id": "66abcdef0123456789abcd01",
    "categoryId": { "_id": "66abc...", "name": "NBA" },
    "title": "Player A vs Player B",
    "playerA": { "apiId": "123", "name": "Player A", "shortCode": "PA", "votes": 0 },
    "playerB": { "apiId": "456", "name": "Player B", "shortCode": "PB", "votes": 0 },
    "totalVotes": 0,
    "commentsCount": 0,
    "sharesCount": 0,
    "is_active": true,
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
}
```
- 404 example response when no active comparison:
```json
{ "status": false, "message": "No active featured comparison found", "data": null }
```

### Swagger documentation
- Visit `GET /api-docs` for interactive API docs.
- Security schemes include `bearerAuth` (JWT placeholder), though current public route does not require auth.

## Admin routes (server-rendered)
- `GET /admin/login` – Render login page
- `POST /admin/authenticate` – Handle login
- `GET /admin/logout` – Logout
- `GET /admin/dashboard` – Dashboard (requires auth)

Featured comparisons management (requires auth):
- `GET /admin/featured-comparisons` – List
- `GET /admin/featured-comparisons/datatable` – Data for table
- `GET /admin/featured-comparisons/create` – Create form
- `POST /admin/featured-comparisons/store` – Create
- `GET /admin/featured-comparisons/edit/:id` – Edit form
- `POST /admin/featured-comparisons/update/:id` – Update
- `GET /admin/featured-comparisons/change-status/:id` – Toggle active (enforces only one active at a time)
- `POST /admin/featured-comparisons/delete/:id` – Delete
- `GET /admin/featured-comparisons/players/search?q=<name>` – Player search (RapidAPI)

## Player search (RapidAPI)
This app searches NBA players via RapidAPI. Ensure:
- `VITE_API_KEY`, `VITE_API_KEY_HOST`, and `VITE_API_BASE_URL` are set.
- Example host: `api-nba-v1.p.rapidapi.com`
- Example base URL: `https://api-nba-v1.p.rapidapi.com/`

## Project structure
```
├─ bin/
│  └─ www               # Server bootstrap (reads PORT, connects DB)
├─ configs/
│  ├─ db.ts             # Mongoose connection
│  ├─ multer.ts         # Multer config
│  └─ swagger.ts        # Swagger config
├─ controllers/
│  ├─ AuthController.ts
│  ├─ FeaturedComparisonController.ts
│  ├─ MediaController.ts
│  └─ Api/FeaturedComparisonController.ts
├─ helpers/
│  └─ generalHelper.ts
├─ middlewares/
│  ├─ ValidateAuth.ts
│  └─ authMiddleware.ts # redirectIfAuthenticated
├─ models/
│  ├─ Category.ts
│  ├─ FeaturedComparison.ts
│  ├─ FeaturedComparisonComments.ts
│  ├─ FeaturedComparisonShares.ts
│  ├─ FeaturedComparisonVotes.ts
│  └─ User.ts
├─ routes/
│  ├─ api.ts
│  ├─ auth.ts
│  ├─ featuredComparison.ts
│  ├─ index.ts
│  └─ users.ts
├─ services/
│  └─ PlayerService.ts
├─ views/               # EJS templates
├─ public/              # Static assets
├─ app.ts               # Express app setup
├─ env.example
└─ package.json
```

## Scripts
- **start**: `node --watch ./bin/www`

If your Node environment cannot execute TypeScript directly, use one of the alternatives shown in the Run section.

## Security notes
- Never commit real secrets. `.env` is ignored by Git.
- Always set `MONGODB_CONNECTION_URL` via environment; do not rely on fallback defaults.

## Troubleshooting
- **Cannot import .ts/ESM errors**: Use `npx ts-node ./bin/www` or `node --loader ts-node/esm ./bin/www`.
- **Session errors**: Ensure `SESSION_SECRET` is set and MongoDB is reachable for session store.
- **Player search returns empty**: Verify RapidAPI credentials (`VITE_*` vars).
- **Swagger assets not loading**: Ensure static assets under `public/` are served and visit `/api-docs`.
