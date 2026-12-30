# RegRight v1.0.2 — Gas Pressure Regulator Field Reference

Built for **Essential Gas Services (EGS)**, Burgaw, NC.

## Features
- **39 verified regulator models** across **9 brands** (Norgas, Maxitrol, Marshall Excelsior, RegO, Fisher, Cavagna, Pietro Fiorentini, Belgas, Elster / American Meter).
- Model identification by brand, model, and part numbers, with **See photos** links to manufacturer pages and spec sources.
- Spring charts, orifice max-inlet ratings, and inlet-pressure vs. capacity tables.
- **Find a Regulator** sizing helper (gas type, inlet pressure, needed outlet pressure, and BTU/hr or CFH load).
- **Cross-Reference** comparable models across brands.
- **Field Diagnosis** symptom-based troubleshooting guide.
- **Shared EGS Field Notes** backed by Cloudflare Workers + D1, with offline caching and automatic sync when signal returns.

## Cloudflare Workers Setup (after importing repo)
1. In Cloudflare Dashboard, go to **Workers & Pages → Create → Import a repository** and select `essentialgasservices/regright`.
2. Click **Deploy** — Cloudflare automatically runs `npm run build` and auto-provisions the `regright-notes` D1 database from `wrangler.jsonc`.
3. Anyone can read and post shared EGS Field Notes without a passcode. Input validation, length limits, and per-IP rate limiting still apply.
4. Optional admin cleanup: set a Worker secret named `ADMIN_KEY` (or `NOTES_PASSCODE`). Then `DELETE /api/notes/:id` with the `X-Admin-Key` header (or `X-Notes-Passcode`) hides that note. If neither secret is set, deleting is disabled. There is no delete control in the app UI.

## Adding EGS field photos
1. Save a compressed photo (preferably WebP or JPEG, about 1600 px on the longest side) in the model's own folder, for example `public/photos/norgas-n5a/front.jpg`.
2. Add the photo to that model's entry in `src/data/`:

```ts
photos: [
  { src: "/photos/norgas-n5a/front.jpg", alt: "Norgas N5A regulator, front view", caption: "EGS field photo" },
],
```

The first photo is shown on cards and the model detail page; tapping it opens an enlarged view. All photos under `public/photos/` are automatically precached for offline use at build time.
