## Task Timeline

The app uses a React/Vite frontend and a FastAPI backend backed by PostgreSQL. JSON files are no longer used at runtime.

### 1. Create the database

Create a PostgreSQL database named `task_timeline`, then copy `backend/.env.example` to `backend/.env` and replace the connection values with your PostgreSQL username, password, host, port, and database.

Example:

```env
DATABASE_URL=postgresql+psycopg2://postgres:your_password@localhost:5432/task_timeline
```

### 2. Start the backend

In PowerShell:

```powershell
cd "C:\Users\hardi\OneDrive\Desktop\task-timeline-updated\backend"
python -m venv tasktimeline_1
.\tasktimeline_1\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python migrate_json.py
python -m uvicorn app.main:app --reload
```

Run `python migrate_json.py` once if you want to import the existing JSON data. The API itself reads and writes PostgreSQL only.

### 3. Start the frontend

In a second PowerShell terminal:

```powershell
cd "C:\Users\hardi\OneDrive\Desktop\task-timeline-updated\frontend"
npm install
npm run dev
```

Open the Vite URL, normally `http://localhost:5173`. The API documentation is available at `http://127.0.0.1:8000/docs`.
