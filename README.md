# Quote Generator with History

A full-stack **Quote Generator** web application built with **React**, **Python Flask**, **Requests**, and **SQLite**. It fetches inspirational quotes from [DummyJSON](https://dummyjson.com/quotes/random) through the Flask backend, prevents duplicate records at the database level, and persists the latest quote history in SQLite across server restarts.

![Quote Generator Desktop View](screenshots/desktop-view.png)

## Features

- **Backend External API Integration**: Flask calls `https://dummyjson.com/quotes/random` via `requests` with an 8-second timeout and OS trust-store SSL support (`truststore`), validating responses before saving.
- **Duplicate-Free SQLite Persistence**: Stores unique quotes in `backend/quotes.db` (`id`, `quote_text`, `author`, `fetched_at`) with a `UNIQUE` constraint on `quote_text` and `INSERT OR IGNORE`.
- **Recent History (Latest 10)**: Displays the newest 10 saved quotes first (`ORDER BY fetched_at DESC, id DESC LIMIT 10`) and preserves history across server restarts.
- **Graceful Error Handling**: Shows friendly error alerts on API timeouts or network failures without clearing existing quote history or displaying a blank page.
- **Editorial UI**: Minimal cream/beige/charcoal/soft-brown/gold palette with loading animations, **Generate New Quote**, **Copy Quote**, and interactive history cards.

## Project Structure

```text
quote-generator/
├── backend/
│   ├── app.py               # Flask REST API & DummyJSON integration
│   ├── database.py          # SQLite schema initialization & queries
│   ├── requirements.txt     # Python dependencies
│   ├── tests/
│   │   └── test_app.py      # Pytest suite (API, duplicates, restart, errors)
│   └── quotes.db            # SQLite database (auto-created on startup)
├── frontend/
│   ├── public/
│   │   └── favicon.ico
│   ├── src/
│   │   ├── components/
│   │   │   ├── Header.jsx
│   │   │   ├── QuoteCard.jsx
│   │   │   └── QuoteHistory.jsx
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── screenshots/
│   └── desktop-view.png
├── LICENSE
├── README.md
└── .gitignore
```

## Database Schema

Table `quotes` in `backend/quotes.db`:

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` |
| `quote_text` | `TEXT` | `NOT NULL UNIQUE` |
| `author` | `TEXT` | `NOT NULL` |
| `fetched_at` | `DATETIME` | `DEFAULT CURRENT_TIMESTAMP` |

## API Documentation

### `GET /api/quote/random`
Fetches a random quote from `https://dummyjson.com/quotes/random`, saves it to SQLite if `quote_text` is unique, and returns:
```json
{
  "id": 1,
  "quote_text": "We Are What We Believe We Are.",
  "author": "C. S. Lewis",
  "fetched_at": "2026-12-14 11:17:02",
  "saved": true
}
```
Returns `504` on timeout or `502` on upstream/invalid response without saving bad data.

### `GET /api/quotes/history`
Returns the latest 10 unique quotes sorted newest-first:
```json
{
  "quotes": [
    {
      "id": 1,
      "quote_text": "We Are What We Believe We Are.",
      "author": "C. S. Lewis",
      "fetched_at": "2026-12-14 11:17:02"
    }
  ],
  "total_saved": 1
}
```

### `GET /api/health`
Verifies Flask and SQLite connectivity:
```json
{
  "status": "ok",
  "database": "connected",
  "saved_quotes": 1
}
```

## Installation & Local Run Steps

### 1. Backend (Flask + SQLite)

```bash
cd backend
python -m venv venv
```

Activate the virtual environment:
- **Windows (PowerShell):** `.\venv\Scripts\Activate.ps1`
- **macOS / Linux:** `source venv/bin/activate`

Install dependencies and start the server:
```bash
pip install -r requirements.txt
python app.py
```
The Flask server runs at `http://127.0.0.1:5000` and creates `backend/quotes.db` automatically.

### 2. Frontend (React + Vite)

In a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser (Vite proxies `/api` requests to `http://127.0.0.1:5000`).

> **Built Production Bundle:** Running `npm run build` in `frontend/` outputs `frontend/dist/`, which Flask also serves directly at `http://127.0.0.1:5000/`.

### 3. Run Automated Backend Tests

```bash
cd backend
.\venv\Scripts\python.exe -m pytest -v
```

## License

This project is licensed under the [MIT License](LICENSE).
