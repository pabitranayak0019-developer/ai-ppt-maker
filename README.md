# SlideForge AI — AI-Powered PowerPoint Generator

A full-stack web application built with **HTML5, CSS3, Vanilla JavaScript, Bootstrap 5, PptxGenJS, jsPDF, and Google Gemini API**.

## Features
- **AI Deck & Outline Generation**: Generate 5–50 structured slides across 10 categories.
- **Multilingual Support**: Native content generation in **English, Hindi (हिन्दी), and Odia (ଓଡ଼ିଆ)**.
- **22 Built-in Themes**: Corporate, Modern, Minimal, Dark, Academic, and Creative presets.
- **Studio Editor**: Edit titles, bullets, layouts, images, custom colors, fonts, and speaker notes live.
- **AI Slide Refinements**: One-click Rewrite, Summarize, and Grammar Fix.
- **Native Exports**: Download editable `.pptx` files (with speaker notes) and 16:9 `.pdf` decks.

## Running Locally (VS Code Live Server)
1. Open the `ai-ppt-maker/` folder in VS Code.
2. Right-click `index.html` and select **Open with Live Server**.
3. Click **API Config** in the top-right navigation bar and paste your Google Gemini API key (stored locally in `localStorage`).

## Deploying Securely to Vercel
1. Push this folder to a GitHub repository.
2. Import the repository into **Vercel**.
3. In Vercel **Project Settings → Environment Variables**, add:
   - `GEMINI_API_KEY` = `your_google_gemini_api_key`
4. Deploy. All frontend requests automatically route through `/api/generate.js` without exposing your API key.