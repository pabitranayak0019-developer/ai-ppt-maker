# SlideForge AI – AI PPT Maker

Generate, edit and export (PPTX / PDF) presentations with Google Gemini.

## Run locally
1. `cp .env.example .env` and put your key in `GEMINI_API_KEY`
2. `npm start` → http://localhost:3000  (no dependencies to install, Node 20+)

Without a key the app still works using the built-in offline slide builder.

## Deploy on Vercel
1. Push this folder to GitHub (or run `vercel` in it).
2. Import the project in Vercel — Framework Preset: **Other**, no build command, no output directory.
3. Project Settings → Environment Variables → add `GEMINI_API_KEY` (Production + Preview) → Redeploy.
4. Open `https://<your-app>.vercel.app/api/health` — it should show `"apiKeyConfigured": true`.

`vercel.json` sets `maxDuration: 60` for the API routes so large decks don't time out.

## Topic photos
Image slides use real photos found by `/api/image` (Pexels if `PEXELS_API_KEY` is set, otherwise Wikimedia Commons).
The AI writes an English photo search for each slide. If no photo is found, a generated diagram is used instead.
Photo credits are printed under the image on the slide.

## Notes
- The API key lives only on the server; the browser never sees it.
- Optional `GEMINI_MODELS` env var (comma-separated) overrides the model fallback order.
