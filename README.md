<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/a587f6c0-035c-4f55-8ad4-d16df18ac260

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set `GEMINI_API_KEY` and `VITE_GOOGLE_MAPS_API_KEY` in `.env.local`.
   The Google Maps key must have Maps JavaScript API and photorealistic 3D map access enabled.
   Restrict the browser key to your site's HTTP referrers in Google Cloud; do not commit it.
3. Run the app:
   `npm run dev`
