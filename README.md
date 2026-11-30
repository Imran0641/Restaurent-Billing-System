# 🍽️ Restaurant Billing System — Setup Guide

## Quick Start

### 1. Set up the database
```bash
# Create the database and tables (run once)
mysql -u root -p < backend/setup.sql
```

### 2. Configure your credentials
```bash
cd backend
cp .env.example .env
# Open .env and set DB_PASSWORD (and other values if needed)
```

Your `.env` file should look like:
```
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_actual_password
DB_NAME=restaurant_db
```

### 3. Install Python dependencies
```bash
cd backend
pip install -r requirements.txt
```

### 4. Start the backend
```bash
cd backend
python app.py
```
You should see:
```
✅ Database connection pool created successfully
 * Running on http://0.0.0.0:5000
```

### 5. Open the frontend
Open `http://localhost:5000` in your browser — the Flask server also serves the frontend.

---

## Test the connection
Visit `http://localhost:5000/api/db-check` — you should see:
```json
{"status": "connected", "message": "Database connected successfully"}
```

---

## Default Login Credentials
| Role    | Username  | Password    |
|---------|-----------|-------------|
| Admin   | admin     | admin123    |
| Cashier | cashier   | cashier123  |
| Kitchen | kitchen   | kitchen123  |

---

## Fixes Applied (v2-05 → fixed)

| # | File | Issue | Fix |
|---|------|-------|-----|
| 1 | `backend/db_config.py` | Hardcoded `'your_password'` | Now reads from `.env` via `python-dotenv` |
| 2 | `backend/db_config.py` | Missing `check_connection()` helper | Added for `/api/db-check` endpoint |
| 3 | `backend/app.py` | No DB-status endpoint | Added `/api/db-check` route |
| 4 | `backend/routes/admin_routes.py` | `image_url` sent as `''` (empty) when file uploaded; update lost existing image if key absent | Now sends actual data-URL; preserves existing URL on update |
| 5 | `backend/routes/kitchen_routes.py` | `datetime` objects crashed JSON serialiser | Converted to `str()` before response |
| 6 | `backend/routes/user_routes.py` | `datetime` objects in receipt crashed JSON | Same fix |
| 7 | `frontend/js/app.js` `saveItem()` | Uploaded image data-URL was never sent to backend (`dbImageUrl = ''`) | Now sends data-URL as `image_url`; also persists in localStorage |
| 8 | `frontend/js/app.js` `saveItem()` | `result.id` undefined in mock path → localStorage key was `NaN` | Falls back to `Date.now()` when `result.id` missing |
| 9 | `frontend/js/api.js` `addMenuItem()` | Mock fallback returned `{success:true}` with no `id` | Now returns `{success:true, id: newId}` |
| 10 | `backend/setup.sql` | No DB schema existed | Created full schema + seed data |
