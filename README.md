Flask backend and static frontend

Run locally (Windows):

1. Create venv and activate:

```powershell
python -m venv venv
venv\Scripts\Activate.ps1  # or venv\Scripts\activate for cmd
```

2. Install dependencies:

```powershell
pip install -r requirements.txt
```

3. Start the server (serves frontend and API):

```powershell
python app.py
```

The app runs on port 5000 by default: http://localhost:5000

Notes:
- The frontend `js/app.js` uses `http://localhost:5000/api` as the API base.
- This backend stores data in memory (for development). Restarting the server clears data.
