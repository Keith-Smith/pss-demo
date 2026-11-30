# Patient Prescreening System (PSS) Demo

Stateless clinical trial prescreening dashboard (**Next.js 16** static export) + **FastAPI** API, packaged as a single container for **Google Cloud Run** (Always Free tier).

## Local Development

### Backend (FastAPI + pytest)
```bash
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements-dev.txt
.venv/bin/pytest -v
.venv/bin/uvicorn main:app --reload --port 8000
```

### Frontend (Next.js)
```bash
cd frontend
npm install
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000/api/pss npm run dev
```

### Docker (Production Parity)
```bash
docker build -t pss-demo .
docker run --rm -p 8080:8080 pss-demo
```
Then open `http://localhost:8080` (health check: `http://localhost:8080/healthz`).

---

## Google Cloud Run + Workload Identity Federation Setup

1. **Enable APIs & create Artifact Registry repo:**
   ```bash
   export PROJECT_ID="your-gcp-project-id"
   export REGION="us-central1"

   gcloud services enable run.googleapis.com artifactregistry.googleapis.com iamcredentials.googleapis.com --project="$PROJECT_ID"
   gcloud artifacts repositories create portfolio-demos --repository-format=docker --location="$REGION" --project="$PROJECT_ID"
   ```
2. **Create a Workload Identity Pool & Provider** for `Keith-Smith/pss-demo` (keyless OIDC from GitHub Actions).
3. **Add GitHub Repository Variables & Secrets:**
   - Variable `GCP_PROJECT_ID`
   - Variable `GCP_REGION` (default `us-central1`)
   - Variable `GCP_AR_REPO` (default `portfolio-demos`)
   - Secret `GCP_WORKLOAD_IDENTITY_PROVIDER`
   - Secret `GCP_SERVICE_ACCOUNT`
4. **Cost Guardrail:** Set a `$1/month` GCP billing budget alert and keep `--min-instances=0 --max-instances=2 --cpu-throttling` on Cloud Run.
