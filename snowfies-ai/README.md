# SNOWFIES AI — Premium Intelligent Chatbot

**SNOWFIES AI** is a full-stack ChatGPT-inspired AI assistant powered by **Google Gemini** (`@google/genai`), built with **React + Vite + Tailwind CSS + Framer Motion** on the frontend and **Node.js + Express + MongoDB** on the backend.

## Features

- **Real-time Gemini Streaming (SSE)**: Live token-by-token responses with **Stop Generating**, automatic retries on transient errors/rate limits, and non-streaming mode toggle.
- **Multimodal Conversations**: Attach images (paste, drag-and-drop, or upload) and code/text/PDF files directly into prompts.
- **Markdown & Syntax Highlighting**: Full GFM tables/lists/blockquotes with language-tagged syntax-highlighted code blocks and 1-click Copy Code buttons.
- **MongoDB Chat History & Search**: Auto-titled conversations grouped into **Today**, **Yesterday**, **Previous 7 Days**, and **Older**, with live search, inline rename, delete, export (`.md` / `.json`), thumbs up/down feedback, and response regeneration.
- **Authentication & Guest Sync**: JWT authentication (`bcryptjs` hashed passwords), guest mode (configurable via `ALLOW_GUEST_MODE`), and automatic syncing of guest conversations upon login or signup.
- **Settings & Themes**: Obsidian Dark (default) and Frost Light themes, model switcher (`gemini-3.5-flash-lite`, `gemini-3-flash-preview`, `gemini-flash-lite-latest`, `gemini-flash-latest`), custom AI instructions, and keyboard shortcuts (`Ctrl+Shift+O`, `Ctrl+K`, `Ctrl+B`, `/`, `Esc`).

## Environment Configuration

Copy `.env.example` values into `server/.env`:

```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
MONGODB_URI=mongodb://127.0.0.1:27017/snowfies-ai
PORT=5000
JWT_SECRET=replace_with_a_strong_random_secret_at_least_32_chars
ALLOW_GUEST_MODE=true
CLIENT_URL=http://localhost:5173
```

> **Security:** Keep `GEMINI_API_KEY` and `JWT_SECRET` strictly in `server/.env`. Never expose API keys in frontend code or commit `.env` files.

## Local Setup & Run

Ensure MongoDB is running locally on `127.0.0.1:27017` (or set `MONGODB_URI` to MongoDB Atlas).

### 1. Backend Server (`PORT=5000`)

```bash
cd server
npm install
npm run dev
```

### 2. Frontend Client (`PORT=5173`)

```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. Vite automatically proxies `/api/*` requests to `http://localhost:5000`.

## Production Deployment

1. Build the frontend:
   ```bash
   cd client
   npm run build
   ```
2. Set `NODE_ENV=production`, `CLIENT_URL`, `MONGODB_URI`, `GEMINI_API_KEY`, `GEMINI_MODEL`, and a strong `JWT_SECRET` on your server host (Render, Railway, Fly.io, VPS, etc.) and deploy `server/` (`npm start`).
3. Host `client/dist` on Vercel, Netlify, Cloudflare Pages, or behind an Nginx reverse proxy forwarding `/api` to your Express backend.
