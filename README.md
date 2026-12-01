# Smart Crop Irrigation

A full-stack irrigation dashboard for monitoring crops and fields and making data-informed watering decisions.

## Features

- Crop and field management
- Soil moisture monitoring and irrigation recommendations
- Weather, alerts, analytics, and irrigation history
- Calculator and advisor views

## Stack

- Frontend: React, TypeScript, Vite
- Backend: Python and Flask
- Data: SQLite

## Run locally

Start the backend:

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment, then install the requirements and start Flask:

```bash
pip install -r requirements.txt
python app.py
```

Start the frontend in a second terminal:

```bash
cd frontend
npm install
npm run dev
```

The local SQLite database is not included because it contains account and farmer profile records, including contact and location fields. Initialize a clean local database with the backend before using the app. Keep local account and farm data out of public repositories.
