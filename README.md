# MeetNote AI — Meeting Action Tracker

## AWS S3 IAM Permissions Required

Grant the IAM user/role configured in `backend/.env` the following permissions on your private S3 bucket:

- `s3:PutObject`
- `s3:GetObject`
- `s3:DeleteObject`

Example IAM policy statement (replace `<YOUR_BUCKET_NAME>`):

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "s3:PutObject",
        "s3:GetObject",
        "s3:DeleteObject"
      ],
      "Resource": "arn:aws:s3:::<YOUR_BUCKET_NAME>/*"
    }
  ]
}
```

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
