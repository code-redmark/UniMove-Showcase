# UniMove Parthenope

UniMove is a client-side mobility showcase for the University of Naples Parthenope. Students can plan routes, compare estimated travel options, share rides, earn sustainability rewards, and explore community mobility analytics.

## Run locally

```sh
npm install
npm run dev
```

Production build and preview:

```sh
npm run build
npm run preview
```

## Maps and routing

Maps and place search use OpenStreetMap and Nominatim. Routes use OpenRouteService when `VITE_ORS_API_KEY` is configured in a local `.env.local` file; without a key, route geometry, distance, duration, and directions come from the public OSRM demo service. Estimated cost and emissions for alternative travel choices are shown for comparison.

Map tiles and route/place lookups require an internet connection. Saved profiles, rides, route history, favorites, settings, and analytics are stored in browser `localStorage`; the installable PWA caches the application shell for offline access.

## Demo data

On first launch the app seeds ten student profiles, fifteen rides, route history, reward points, and analytics. The user manager can create, edit, delete, or switch between local demo profiles. No account or backend is used.
