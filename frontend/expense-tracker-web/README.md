# Expense Tracker (web)

React + Vite web frontend for your Django backend.

## Run locally
1. Backend (in `backend/`): `python manage.py runserver`
   - `.env` needs `DJANGO_DEBUG=True`
2. Frontend (this folder):
   ```
   npm install
   npm run dev
   ```
3. Open http://localhost:5173

In development, `/api` is proxied to http://127.0.0.1:8000, so no CORS setup is needed.
Different backend address? `DJANGO_URL=http://127.0.0.1:9000 npm run dev`

## Deploy
Set `VITE_API_URL` to your backend URL, then `npm run build` and host the `dist/` folder.
On the backend set `CORS_ALLOWED_ORIGINS=https://your-frontend-url` (no trailing slash).
