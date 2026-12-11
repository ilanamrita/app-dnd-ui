# Tales at the Table

A Dungeons & Dragons campaign dashboard built with React, TypeScript, Vite, Tailwind CSS, and React Router. Dungeon Masters and players have different dashboards. Campaign sections have their own routes and placeholder pages.

## Run locally

Use Node.js 20.19+ on Node 20, or Node.js 22.12 or newer.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite to sign in. Start MongoDB and the Spring Boot API first, as described below. To check types, build for production, and preview the build locally, run:

```sh
npm run typecheck
npm run build
npm run preview
```

For production, serve the generated `dist/` directory. Configure the host to serve `index.html` for client-side routes like `/player-tracker` so direct links and refreshes work. Forward `/api` requests on the same origin to the Spring Boot backend.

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
2. Add an entry to `dashboardCards` with a `title`, an `image`, a unique `route` beginning with `/`, and an optional Lucide `icon`. Set `userType` to `dm` or `player` to limit the section to one dashboard, or omit it to share the section.
3. Visit the dashboard and follow the new card. Both the card and its placeholder route are registered from the same configuration.

The home grid displays one column below 640px, two columns from 640px, and three columns from 1024px. The shared layout is in `src/layouts/`, page views in `src/pages/`, reusable UI in `src/components/`, and shared TypeScript types in `src/types/`.

## Connect the Spring Boot API

Start MongoDB and run `mvn spring-boot:run` in the separate
[app-dnd-backend repository](https://github.com/ilanamrita/app-dnd-backend).
Vite forwards `/api` to `http://127.0.0.1:3001` for development and preview.
Visit `/api/health` on the Vite URL to check the connection.

Configure MongoDB in the backend checkout. If you have an existing
local `.env.server` from the previous Node API, copy the settings to the backend
checkout and keep the file private. Accounts remain in `dnd.login`.
