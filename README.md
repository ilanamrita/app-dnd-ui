# The DM’s Grimoire

A Dungeons & Dragons campaign dashboard built with React, TypeScript, Vite, Tailwind CSS, and React Router. The six campaign sections have their own routes and placeholder pages.

## Run locally

Use Node.js 20.19+ on Node 20, or Node.js 22.12 or newer.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite to sign in. Start the local API and MongoDB first, as described below. To check types, build for production, and preview the build locally, run:

```sh
npm run typecheck
npm run build
npm run preview
```

For production, serve the generated `dist/` directory. Configure the host to serve `index.html` for client-side routes like `/player-tracker` so direct links and refreshes work.

## Replace images

All seven placeholder JPEGs live in `src/assets/images/`.

| Asset | Used for |
| --- | --- |
| `background.jpg` | Fixed app background |
| `player-tracker.jpg` | Player Tracker |
| `story-tracker.jpg` | Story Tracker |
| `encounter-tracker.jpg` | Encounter Tracker |
| `dm-notes.jpg` | DM Notes |
| `timeline.jpg` | Timeline |
| `flowcharts.jpg` | Flowcharts |

Replace a file with a JPEG of the same name. Use a wide image for the background and landscape images with subjects near the center for the cards. Images fill each frame and crop at the edges as needed. If you change a card filename or format, update its import in `src/config/dashboard.ts`. The background image is imported in `src/layouts/AppLayout.tsx`.

## Customize the theme

Edit `src/styles/theme.css` to change the colors and font families in the Tailwind `@theme` block. The same file defines the background blur (`--background-blur`, default `4px`) and the dark overlay opacity (`--background-overlay-opacity`, default `0.68` on a 0–1 scale). The fonts are bundled locally through Fontsource. Change the imports in `src/main.tsx` when adding a new font.

## Add a card

1. Add its artwork to `src/assets/images/` and import it in `src/config/dashboard.ts`.
2. Add an entry to `dashboardCards` with a `title`, an `image`, a unique `route` beginning with `/`, and an optional Lucide `icon`.
3. Visit the dashboard and follow the new card. Both the card and its placeholder route are registered from the same configuration.

The home grid displays one column below 640px, two columns from 640px, and three columns from 1024px. The shared layout is in `src/layouts/`, page views in `src/pages/`, reusable UI in `src/components/`, and shared TypeScript types in `src/types/`.

## Connect local MongoDB

Start your existing MongoDB service. The API defaults to `mongodb://127.0.0.1:27017`.
For a different MongoDB port or a connection that requires credentials, copy
`.env.server.example` to `.env.server` and update `MONGODB_URI`. Git ignores
`.env.server`. Keep its contents private.

Run `npm run dev:api` alongside `npm run dev`. Visit `/api/health` on the Vite
dev URL, or open `http://127.0.0.1:3001/api/health` directly. The endpoint
returns HTTP 200 if MongoDB replies to a ping and 503 if it is unreachable.
If you change `API_PORT`, update the Vite proxy target to match.

The health check works without a database or collection name. Sign in with an existing account or select **Register** to create a Player or DM account in the `dnd.login` collection. Registration creates a case-insensitive unique index on email. Existing duplicate emails need to be resolved before that index can be created.
The `password` field accepts `scrypt:<hex salt>:<hex hash>` with a 16-byte
salt, 64-byte hash, and scrypt parameters N=131072, r=8, p=1. Sessions are
kept in memory for up to eight hours and end when the API restarts.

This setup is for local development. The Vite production build contains the
frontend, and the MongoDB connection runs in the separate Node.js API.

## Email verification for registration

Registration creates an account only after the user enters the six-digit code
sent to their email. In Git-ignored `.env.server`, set `SMTP_HOST`,
`SMTP_PORT`, `SMTP_FROM`, and the provider's `SMTP_USER` and `SMTP_PASSWORD`
if authentication is required. Use a sender address approved by your provider,
then restart the API. Port 465 uses implicit TLS. Other ports require STARTTLS
for remote hosts. A mail catcher on localhost can be used to test delivery
without sending external mail.

Codes expire after 10 minutes or five incorrect guesses. To request another
code, return to the registration details and submit the form again after one
minute. Unfinished registrations are kept in memory and are cleared when the
API restarts. Existing accounts can continue to log in.
