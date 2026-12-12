# Alma

A single-user analytics workspace with React, FastAPI, pandas, NumPy and Plotly. Use Python 3.12 and Node 24.

```sh
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
npm ci
npm run build
npm start
```

Open http://localhost:3000. Rebuild after editing the frontend. Run npm test while the app is running to exercise CSV import, cleaning, grouped query, download and mobile width. The smoke test expects Chromium at /usr/bin/chromium.

## Data sources

CSV files need a header and UTF-8 encoding. Excel imports the first worksheet. Limits are 12 MB, 50,000 rows and 100 columns. Use one row per observation and ISO dates. Detected dates are normalized to UTC calendar days, so remove time-sensitive fields from duplicate cleaning or retain a separate unique key. The working copy lives in the browser tab and resets on refresh. Export before switching datasets. The date range filters dashboard, queries, reports and CSV downloads. Quality checks and cleaning use all rows.

For PostgreSQL, set ALMA_DSN in the server environment to a psycopg connection string for a read-only role and set ALMA_VIEW to a schema-qualified view such as analytics.daily_sales. Restart the server and choose Import data. Only expose a view whose entire contents may be read by everyone with app access. Keep the app private. It has no built-in user authentication or tenant isolation.

## Interpretation

Dashboard recommendations use column types and cardinality. Totals assume additive numeric measures. Use Explore to inspect ranges and averages before choosing KPIs. Comparisons use the preceding calendar window and may include partial periods. Non-date trend charts preview the first 100 rows. Ask Alma parses common aggregation phrases locally. It supports questions such as "average revenue by category" and does not parse arbitrary filters or joins. Insights use descriptive statistics.


## Report authoring

- On Datasets, use Calculated column to add row arithmetic, text cleanup or a calendar period. Combine data adds lookup attributes from a CSV or Excel table using a left or inner join on a unique lookup key. Append rows accepts matching column names. These operations materialize results. Recreate the column or join after importing new source data.
- Dashboard filters combine selected values within a field using OR and fields using AND. Click a category legend or a matrix cell to narrow the report. Click the row count to search, sort and page through underlying records. Search in this dialog does not change the export.
- Measure supports sum, average, minimum, maximum, nonblank count, distinct nonblank count, difference of sums and percentage ratio of sums. Filtered measures appear on the dashboard, in the report and as matrix options. Use Calculated column for row-level arithmetic before aggregation.
- Bookmarks store the layout, current date window and filters. Save / Open writes named snapshots including all rows to IndexedDB on this browser and origin. Use only on a trusted device. Clearing site storage removes reports. Imports and cleaning reset the working dashboard. Save before changing data. Saved reports are independent copies.
- Run node reporting.cjs with the server running to verify a lookup join, calculated margin, filters, pivot selection, bookmarks and saved report restoration on the bundled 50,000-row file.

## Scope

This is a single-user application. It does not implement PBIX interchange, DAX or Power Query M, a live relationship model, DirectQuery, scheduled gateways, server-side access policies, tenant administration or shared publishing. A future multi-user deployment needs identity, authenticated storage and authorization before sharing business data.

## Visual gallery and sizing

Add visual opens a searchable gallery of up to 46 types, depending on available fields. Group limits and sampling notes appear under charts. For maps, select an English country-name field. Boundaries are bundled locally from Natural Earth via world-atlas at 1:110m resolution. Small territories may be absent. Bubble size represents absolute magnitude. The original sales dataset has regions only.

Drag a chart's lower corner or focus its handle and press arrow keys. Double-click or press Home to reset. The two overview charts share the row width. Added visuals snap to a 12-column grid and wrap as needed. Below 981 CSS pixels panels use the full width and support vertical sizing. Capture a bookmark or save a report to retain sizes. Run node resize.cjs and node visuals.cjs with the server active to check sizing and rendering. The gallery test adds a temporary synthetic Country column to the bundled CSV in memory.

## Missing values

Open Data quality → Fill missing values. Each estimate uses non-null observations from the full working column. The numeric default is median when an IQR outlier exists or the absolute mean–median difference exceeds 20% of the population standard deviation. Otherwise it is mean. Repeated values support mode, with an explicit choice for ties. Dates, likely identifiers, text with no unique mode, and columns with fewer than two observations default to Skip. Fully empty columns cannot be estimated. These suggestions are heuristics. Check whether the estimates make sense before applying, especially for categories and columns with many gaps. Use Undo fills to reverse the last fill before another dataset change. Save a report to retain changes after refresh. Run node impute.cjs with the server running to test the workflow.
