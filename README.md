# MeetNote AI — Meeting Action Tracker

## Run Backend (Django + DRF on :8000)

```bash
cd backend
python -m venv .venv
# Activate venv:
# Windows PowerShell: .venv\Scripts\Activate.ps1
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python manage.py makemigrations
python manage.py migrate
python manage.py runserver 8000
```

## Run Frontend (Vite + React + Tailwind on :5173)

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
