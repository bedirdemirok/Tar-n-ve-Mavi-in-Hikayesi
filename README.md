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
2. Set `GEMINI_API_KEY` in `.env.local`. The Esri satellite map does not require an API key.
   It needs an internet connection to load Esri World Imagery tiles.
3. Run the app:
   `npm run dev`
