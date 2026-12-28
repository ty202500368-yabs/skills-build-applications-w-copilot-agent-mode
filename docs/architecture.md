# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Record your plan here before editing code.

- Presentation tier decision: Keep React routes and view components separate from API access. Use the shared `src/api/client.ts` helper for relative `/api` requests, and give each capability a loading state, meaningful empty state, rendered data state, and accessible error alert.
- Logic tier decision: Keep Express routes as thin HTTP adapters and place validation and domain operations in `src/services/octofitService.ts`. Convert malformed input and missing references into deliberate `4xx` responses; do not expose cast errors as `500` responses.
- Data tier decision: Define required fields and defaults in the Mongoose models and preserve referential links between users, teams, and activities. Keep seed behavior idempotent and ensure seeding does not remove unrelated records.
- Activity tracking approach: Validate `userId`, `teamId`, `type`, and `minutes`, including object IDs and existing user/team references. Store the linked `user`, `team`, `type`, `minutes`, computed `points`, and `occurredAt`; list activities through the existing service.
- Team management approach: Require `name` and `mascot`, default `members` to an empty array, and retain submitted names and mascots in API responses. Support creating and listing teams with member IDs.
- Leaderboard approach: Aggregate activity `points` by team, sort totals highest first, and assign a 1-based rank while returning `teamName`, `totalPoints`, and `rank`.
- Workout suggestions approach: Find the seeded or requested user by email, determine a focus from recent activity or the user's fitness goal, and return matching workouts with a human-readable reason. Return a deliberate `4xx` for an unknown email.

## Test plan

Record the commands you run and what each failure means.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend`
  - Start here; 4 model-validation failures indicate missing required fields or model defaults, while the seed test should verify that representative data is created and unrelated records remain intact.
- API command: `npm run test:api --prefix octofit-tracker/backend`
  - Run after the data tier passes. Failures for activity/team creation mean the service placeholders remain; leaderboard and workout failures indicate missing aggregation or user-pattern matching.
- Frontend command: `npm test --prefix octofit-tracker/frontend`
  - Run after API behavior is stable. Failures indicate missing route rendering or absent loading, empty, data, and error states.
- Backend build command: `npm run build --prefix octofit-tracker/backend`
  - Run after API implementation to catch TypeScript errors with no runtime output.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend`
  - Run last to verify the React and Vite production bundle.
