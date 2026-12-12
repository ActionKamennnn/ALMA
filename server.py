import json, os
import pandas as pd
import numpy as np
from fastapi import FastAPI, UploadFile, HTTPException
from fastapi.staticfiles import StaticFiles

app = FastAPI(title="Alma")


def profile(df):
    if df.empty or len(df) > 50000 or len(df.columns) > 100:
        raise HTTPException(400, "Use 1–50,000 rows and up to 100 columns.")
    df.columns = df.columns.map(str)
    df = df.replace([np.inf, -np.inf], np.nan)
    stats = []
    for c, s in df.items():
        numeric = pd.api.types.is_numeric_dtype(s) and s.dtype != bool
        info = dict(
            name=c,
            missing=int(s.isna().sum()),
            unique=s.nunique(),
            type="Number" if numeric else "Text",
        )
        if numeric and s.count():
            q, r = s.quantile([0.25, 0.75])
            low, high = q - 1.5 * (r - q), r + 1.5 * (r - q)
            info.update(
                low=float(low),
                high=float(high),
                outliers=int(((s < low) | (s > high)).sum()),
                mean=float(s.mean()),
                minimum=float(s.min()),
                maximum=float(s.max()),
            )
        elif (
            not numeric
            and s.count()
            and (
                pd.api.types.is_datetime64_any_dtype(s)
                or s.dropna().astype(str).str.contains(r"\d[-/]\d").all()
            )
        ):
            dates = pd.to_datetime(s, errors="coerce", utc=True)
            if dates.count() == s.count():
                info["type"] = "Date"
                df[c] = dates.dt.strftime("%Y-%m-%d")
        stats.append(info)
    return dict(
        rows=json.loads(df.to_json(orient="records")),
        stats=stats,
        duplicates=int(df.duplicated().sum()),
    )


@app.get("/api/sample")
def sample():
    rng = np.random.default_rng(42)
    rows = []
    values = [
        26,
        32,
        29,
        36,
        38,
        31,
        33,
        42,
        49,
        43,
        40,
        46,
        39,
        36,
        43,
        51,
        48,
        55,
        62,
        54,
        48,
        51,
        46,
        57,
        64,
        59,
        54,
        62,
        70,
        67,
    ]
    for i, d in enumerate(pd.date_range("2025-04-02", periods=60)):
        total = values[i - 30] if i >= 30 else 24 + i * 0.86 + rng.uniform(-7, 7)
        for cat, share in zip(
            ["Electronics", "Furniture", "Clothing", "Accessories"],
            [0.427, 0.268, 0.187, 0.118],
        ):
            sales = round(total * 1000 * share * rng.uniform(0.94, 1.06))
            rows.append(
                [
                    d,
                    cat,
                    sales,
                    round(sales / rng.uniform(83, 167)),
                    round(sales * rng.uniform(0.13, 0.35)),
                    round(rng.uniform(35, 85) + i * 0.24),
                ]
            )
    return profile(
        pd.DataFrame(
            rows,
            columns=["Date", "Category", "Revenue", "Orders", "Profit", "Customers"],
        )
    )


@app.post("/api/import")
def upload(file: UploadFile):
    if file.size > 12_000_000:
        raise HTTPException(400, "Maximum file size is 12 MB.")
    try:
        reader = (
            pd.read_csv if file.filename.lower().endswith(".csv") else pd.read_excel
        )
        df = reader(file.file, nrows=50001)
    except Exception:
        raise HTTPException(400, "Check the file format and header row.")
    return profile(df)


@app.get("/api/sql")
def sql():
    dsn = os.getenv("ALMA_DSN") or os.getenv("INSIGHTIQ_DSN")
    if not dsn:
        raise HTTPException(
            400, "Configure ALMA_DSN and ALMA_VIEW on the server first."
        )
    import psycopg
    from psycopg import sql

    with psycopg.connect(dsn, connect_timeout=5) as db:
        db.read_only = True
        view = sql.Identifier(*os.getenv("ALMA_VIEW", os.getenv("INSIGHTIQ_VIEW", "public.sales")).split("."))
        cur = db.execute(sql.SQL("SELECT * FROM {} LIMIT 50001").format(view))
        return profile(
            pd.DataFrame(cur.fetchall(), columns=[a.name for a in cur.description])
        )


@app.post("/api/profile")
def refresh(rows: list[dict]):
    return profile(pd.DataFrame(rows))


app.mount("/", StaticFiles(directory="dist", html=True))
