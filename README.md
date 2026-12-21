# Doctor Portal — Frontend

Angular 21 single-page application for the ophthalmology clinic website and
its admin panel. The API is a separate .NET 10 project under `BackEnd/`.

## Prerequisites

- Node.js 22+ and npm
- The backend API running locally (default `https://localhost:7028/api`, see
  `src/environments/environment.ts`)

## Development

```bash
npm install
npm start
```

Open `http://localhost:4200/`. The public site is available at `/`; the admin
panel lives under `/admin-panel` and requires an Admin account created through
the API.

Environment files:

- `src/environments/environment.ts` — local development
- `src/environments/environment.prod.ts` — production builds

## Tests and production build

```bash
npm test -- --watch=false
npm run build -- --configuration production
```

The production build enables SSR/prerendering and outputs to `dist/DoctorProtal`.

## Project layout

- `src/app/features` — public pages and admin screens
- `src/app/core` — models, HTTP interceptors, API services and shared helpers
- `src/app/layout` — header, footer, sidebar and admin shell
- `src/app/shared` — reusable UI pieces
- `public` — static files copied as-is
