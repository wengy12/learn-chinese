# Learn Chinese (local PWA)

Offline-first flashcards for Chinese vocabulary. Data lives in **IndexedDB** via **Dexie**; the shell is a **Vite + React** PWA. Product rules and schema are in [`docs/IMPLEMENTATION_PLAN.md`](docs/IMPLEMENTATION_PLAN.md). Optional **self-hosted auth API** is documented in [`docs/AUTH.md`](docs/AUTH.md).

## Commands

```bash
npm install
npm run dev      # http://localhost:5173
npm run dev:full # Vite + API (see docs/AUTH.md)
npm run build    # production bundle + service worker
npm run preview  # serve dist locally
npm run lint
```

## Key layout

- `src/app` — entry, router, global styles
- `src/entities` — Dexie models, dictionary CRUD, spaced repetition
- `src/features` — folders (tag decks), study session, add word, auth (login/register)
- `src/shared` — theme hook, FAB, undo snackbar, `apiFetch` for cookie session
- `server/` — optional Express API (SQLite + httpOnly session)

## Notes

- **Theme** follows the OS (`prefers-color-scheme`) via a `dark` class on `<html>`.
- **Decks** are derived from **tags** on words plus `tagMeta` (colors / popularity).
- Replace placeholder PNGs in `public/` with real app icons when ready.
