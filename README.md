# 🇮🇹 UniMove Parthenope

UniMove è una vetrina di mobilità completamente lato client per l'Università degli Studi di Napoli Parthenope. Gli studenti possono pianificare percorsi, confrontare opzioni di viaggio stimate, condividere passaggi, ottenere premi legati alla sostenibilità ed esplorare analisi aggregate sulla mobilità della comunità universitaria.

## Avvio in locale

```sh
npm install
npm run dev
```

Build di produzione e anteprima:

```sh
npm run build
npm run preview
```

## Pubblicazione su GitHub Pages

I push su `main` pubblicano automaticamente l'app su [GitHub Pages](https://code-redmark.github.io/UniMove-Showcase/). Il workflow si può avviare anche manualmente dalla scheda Actions.

## Mappe e routing

Le mappe e la ricerca dei luoghi utilizzano OpenStreetMap e Nominatim. I percorsi utilizzano OpenRouteService quando `VITE_ORS_API_KEY` è configurata in un file locale `.env.local`; in assenza della chiave, la geometria del percorso, la distanza, la durata e le indicazioni vengono ottenute dal servizio demo pubblico OSRM. Per consentire il confronto tra diverse modalità di viaggio vengono mostrati anche costi ed emissioni stimati.

Le tile delle mappe e le richieste di ricerca luoghi/percorsi richiedono una connessione Internet. Profili salvati, passaggi, cronologia percorsi, preferiti, impostazioni e dati analytics vengono memorizzati nel `localStorage` del browser; la PWA installabile mantiene in cache la struttura dell'applicazione per consentire l'accesso offline.

## Dati demo

Al primo avvio l'applicazione genera automaticamente dieci profili studente, quindici passaggi, una cronologia dei percorsi, punti premio e dati analytics. Il gestor



# 🇬🇧 UniMove Parthenope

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

## Deployment to GitHub Pages

Pushes to `main` automatically publish the app to [GitHub Pages](https://code-redmark.github.io/UniMove-Showcase/). The workflow can also be started manually from the Actions tab.

## Maps and routing

Maps and place search use OpenStreetMap and Nominatim. Routes use OpenRouteService when `VITE_ORS_API_KEY` is configured in a local `.env.local` file; without a key, route geometry, distance, duration, and directions come from the public OSRM demo service. Estimated cost and emissions for alternative travel choices are shown for comparison.

Map tiles and route/place lookups require an internet connection. Saved profiles, rides, route history, favorites, settings, and analytics are stored in browser `localStorage`; the installable PWA caches the application shell for offline access.

## Demo data

On first launch the app seeds ten student profiles, fifteen rides, route history, reward points, and analytics. The user manager can create, edit, delete, or switch between local demo profiles. No account or backend is used.


e utenti consente di creare, modificare, eliminare o passare da un profilo demo locale all'altro. Non vengono utilizzati account né backend.
