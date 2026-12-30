# RegRight v1.0.1 — Gas Pressure Regulator Field Reference

Built for **Essential Gas Services (EGS)**, Burgaw, NC.

## Features
- **39 verified regulator models** across **9 brands** (Norgas, Maxitrol, Marshall Excelsior, RegO, Fisher, Cavagna, Pietro Fiorentini, Belgas, Elster / American Meter).
- Custom SVG drawings for each regulator family plus verified links to each manufacturer's spec sheet and catalog photos.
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
