# Run Alma

Extract the ZIP first. Run commands from the Alma folder containing server.py. The sample dashboard and file imports work without a database. The included public/sales-50000.csv file contains synthetic test data.

## Quick start with Python 3.12

The ZIP includes the compiled frontend in dist. No Node installation is needed unless you edit the frontend.

Windows PowerShell

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn server:app --port 3000
```

macOS or Linux

```sh
python3.12 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m uvicorn server:app --port 3000
```

Open http://localhost:3000 in a recent browser. Stop the server with Ctrl+C. To rebuild from source see README.md.

## Docker

```sh
docker build -t alma .
docker run --rm -p 127.0.0.1:3000:3000 alma
```

## Hosting on Render

1. Put the extracted contents of Alma into a private GitHub repository. Dockerfile, render.yaml and package.json should appear in the repository root. Include public/sales-50000.csv and the npm lockfile. The dist folder is ignored because Docker rebuilds it.
2. In Render use New → Blueprint, connect that repository, inspect the plan and deploy. Alternatively create a Web Service with Docker runtime and the included Dockerfile. Choose a supported plan with enough memory for your dataset.
3. Visit the service URL and test with the sample CSV. The server reads the host's PORT variable. Static-only hosting cannot run the Python API.

## Privacy and optional Supabase

Alma has no sign-in. A public URL gives visitors access to the app and any configured database view. Use synthetic data for a public demo. Protect private deployments with authentication before connecting sensitive data. Do not place credentials or private datasets in the repository, public or dist.

For PostgreSQL imports set ALMA_DSN and ALMA_VIEW in the hosting provider's secret environment settings. Use a dedicated read-only role and an authorized table or view. For Supabase use a session pooler URI with TLS and URL-encoded credentials. Locally copy .env.example to .env, supply the values and add --env-file .env to the uvicorn command. For Docker use docker run --rm --env-file .env -p 127.0.0.1:3000:3000 alma.

Save / Open stores reports in the current browser on the current domain. This archive does not include personal reports, credentials or cloud database contents.
