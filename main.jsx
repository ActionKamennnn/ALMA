import React, { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Moon,
  Sun,
  LayoutDashboard,
  Database,
  ShieldCheck,
  FileText,
  Settings2,
  PanelLeft,
  ChevronRight,
  ChevronDown,
  ChevronsUpDown,
  Sparkles,
  Download,
  Plus,
  CalendarDays,
  DollarSign,
  ShoppingBag,
  Users,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  Ellipsis,
  Building2,
  UploadCloud,
  X,
  ArrowRight,
  Table2,
  SlidersHorizontal,
  Lightbulb,
  ChartPie,
  Target,
  Search,
  Layers,
  Check,
  Activity,
} from "lucide-react";
import "@fontsource-variable/dm-sans";
import "./style.css";
const colors = [
  "#009b85",
  "#6085ef",
  "#a27ae9",
  "#f5ab56",
  "#ed7784",
  "#599da6",
];
const pages = ["Dashboard", "Datasets", "Data quality", "Explore", "Reports"];
const icons = [LayoutDashboard, Database, ShieldCheck, Search, FileText];
const sum = (a, k) => a.reduce((s, r) => s + (+r[k] || 0), 0);
const fmt = (v, k = "", short = false) =>
  (/revenue|profit|sales|price|cost|amount/i.test(k) ? "$" : "") +
  v.toLocaleString("en-US", {
    maximumFractionDigits: short ? 1 : 2,
    notation: short ? "compact" : "standard",
  });
const group = (rows, k, m) =>
  Array.from(
    Map.groupBy(rows, (r) => String(r[k] ?? "(Blank)")),
    ([label, a]) => [label, m ? sum(a, m) : a.length],
  );
const dateStr = (s) =>
  new Date(s + "T00:00:00Z").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
async function api(path, data) {
  const res = await fetch(
    "/api/" + path,
    !data
      ? {}
      : data instanceof FormData
        ? { method: "POST", body: data }
        : {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
          },
  );
  if (!res.ok)
    throw Error(
      (await res.json().catch(() => ({}))).detail ||
        "Could not process the data. Check your source.",
    );
  return res.json();
}
function Select({ list, value, onChange, ...props }) {
  return (
    <select {...props} value={value} onChange={(e) => onChange(e.target.value)}>
      {list.map((v) => (
        <option key={v}>{v}</option>
      ))}
    </select>
  );
}
function Line({ data, old = [], color, mini, metric, dated }) {
  const [hover, H] = useState(null),
    id = React.useId(),
    max = Math.max(...data.concat(old).map((d) => d[1]), 1),
    min = Math.min(...data.concat(old).map((d) => d[1]), 0);
  const top = mini
    ? max
    : Math.ceil(max / 4 / 10 ** Math.floor(Math.log10(max / 4))) *
      4 *
      10 ** Math.floor(Math.log10(max / 4));
  const base = mini ? Math.min(...data.map((d) => d[1])) : min;
  const x = (i) => (i * 600) / Math.max(1, data.length - 1),
    y = (v) => 185 - (175 * (v - base)) / (top - base || 1);
  function path(a) {
    return a
      .map(([_, v], i) => (i ? "L" + x(i) + "," + y(v) : "M0," + y(v)))
      .join(" ");
  }
  const label = (s) => (dated ? dateStr(s) : s);
  return (
    <div
      className={mini ? "mini" : "plot"}
      onMouseLeave={() => H(null)}
      onMouseMove={(e) => {
        if (!mini)
          H(
            Math.round(
              Math.max(
                0,
                Math.min(
                  1,
                  (e.clientX - e.currentTarget.getBoundingClientRect().left) /
                    e.currentTarget.offsetWidth,
                ),
              ) *
                (data.length - 1),
            ),
          );
      }}
    >
      {!mini &&
        [0, 1, 2, 3, 4].map((i) => (
          <div
            className="gridline"
            key={i}
            style={{ top: (10 + (175 * i) / 4) / 2 + "%" }}
          >
            <span>{fmt(top - ((top - base) * i) / 4, metric, true)}</span>
          </div>
        ))}
      <svg
        viewBox="0 0 600 200"
        preserveAspectRatio="none"
        width="100%"
        height="100%"
      >
        <defs>
          <linearGradient id={id} x2="0" y2="1">
            <stop stopColor={color} stopOpacity=".22" />
            <stop offset="1" stopColor={color} stopOpacity=".01" />
          </linearGradient>
        </defs>
        <path d={path(data) + " L600,185 L0,185Z"} fill={"url(#" + id + ")"} />
        {[old, data].map((a, i) => (
          <path
            key={i}
            d={path(a)}
            stroke={i ? color : "#b4becb"}
            strokeWidth={i ? (mini ? 1.8 : 2.7) : 2}
            vectorEffect="non-scaling-stroke"
            strokeLinejoin="round"
            strokeDasharray={i ? "" : "5 5"}
            fill="none"
          />
        ))}
      </svg>
      {!mini && (
        <div className="axis">
          {data
            .filter(
              (_, i) =>
                i % Math.ceil(data.length / 6) === 0 ||
                (i === data.length - 1 &&
                  data.length % Math.ceil(data.length / 6) !== 1),
            )
            .map(([s]) => (
              <span key={s}>{label(s)}</span>
            ))}
        </div>
      )}
      {hover != null && data[hover] && (
        <aside style={{ left: Math.min(75, x(hover) / 6) + "%" }}>
          {label(data[hover][0])}
          <br />
          {fmt(data[hover][1], metric)}
        </aside>
      )}
    </div>
  );
}
import {
  ChartColumn,
  ChartLine,
  ChartScatter,
  ChartArea,
  ChartBar,
  ChartColumnStacked,
  ChartSpline,
  Pencil,
} from "lucide-react";
const types = {
  Columns: ChartColumn,
  Ranking: ChartBar,
  Pie: ChartPie,
  Line: ChartLine,
  Area: ChartArea,
  Stacked: ChartColumnStacked,
  Histogram: Activity,
  Scatter: ChartScatter,
  Bubble: Target,
};
import {
  Gauge,
  Map as GeoIcon,
  ChartNetwork,
  Workflow,
  ChartColumnBig,
  Grid3X3,
  ChartNoAxesCombined as ComboIcon,
  ChartCandlestick,
  ChartBarStacked,
  ChartSpline as CurveIcon,
  ChartPie as SegmentIcon,
  ChartArea as FillIcon,
  ChartScatter as PlotIcon,
  ChartBar as RankIcon,
  ChartLine as TrendIcon,
  ChartColumn as ColumnIcon,
  GitFork,
  ChartGantt,
  ChartColumnStacked as StackIcon,
  PanelTop,
  BookOpen,
  ChartRadar,
} from "lucide-react";
const Advanced = React.lazy(() => import("./Advanced.jsx"));
const families = {
  Comparison: {
    "Stacked combo": ComboIcon,
    Columns: ColumnIcon,
    Ranking: RankIcon,
    Stacked: StackIcon,
    "Stacked bars": ChartBarStacked,
    "Clustered bars": RankIcon,
    "Clustered columns": ColumnIcon,
    "100% bars": ChartBarStacked,
    "100% columns": StackIcon,
    Combo: ComboIcon,
    Lollipop: ChartColumnBig,
    Waterfall: ChartGantt,
  },
  Trend: {
    Ribbon: Workflow,
    Line: TrendIcon,
    Area: FillIcon,
    Spline: CurveIcon,
    Step: Activity,
    Cumulative: TrendingUp,
    "Dual line": TrendIcon,
    "Multi-line": TrendIcon,
    "Stacked area": FillIcon,
    "100% area": FillIcon,
  },
  Composition: {
    Pie: SegmentIcon,
    Donut: ChartPie,
    Rose: SegmentIcon,
    Funnel: Filter,
    Treemap: LayoutDashboard,
    Sunburst: SegmentIcon,
    Sankey: Workflow,
    Tree: GitFork,
    Radar: ChartRadar,
  },
  Distribution: {
    Histogram: Activity,
    Scatter: PlotIcon,
    Bubble: Target,
    "Box plot": ChartCandlestick,
    Heatmap: Grid3X3,
  },
  Geography: { "Filled map": GeoIcon, "Bubble map": GeoIcon },
  Reporting: {
    "Multi-row card": PanelTop,
    Gauge,
    Card: PanelTop,
    KPI: Target,
    Table: Table2,
    Matrix: Grid3X3,
    Slicer: Filter,
    Narrative: BookOpen,
  },
};
const catalog = Object.assign({}, ...Object.values(families));
const dual = ["Combo", "Dual line"];
const splitTypes = [
  "Ribbon",
  "Stacked combo",
  "Stacked",
  "Stacked bars",
  "Clustered bars",
  "Clustered columns",
  "100% bars",
  "100% columns",
  "Stacked area",
  "100% area",
  "Multi-line",
  "Sunburst",
  "Tree",
  "Sankey",
  "Heatmap",
  "Matrix",
];
function Visual({ spec, rows, apply }) {
  const { type, x, y, z, target } = spec;
  if (Object.hasOwn(types, type)) return <Original spec={spec} rows={rows} />;
  const value = y ? sum(rows, y) : rows.length;
  if (type === "Multi-row card")
    return (
      <div className="multi">
        {group(rows, x, y)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 8)
          .map(([k, v]) => (
            <div key={k}>
              <sub>{k}</sub>
              <b>{fmt(v, y)}</b>
            </div>
          ))}
        <sub>Top 8 groups</sub>
      </div>
    );
  if (["Card", "KPI"].includes(type))
    return (
      <div className="bigKpi">
        <sub>{y || "Records"}</sub>
        <strong>{fmt(value, y)}</strong>
        {type === "KPI" &&
          (+target > 0 ? (
            <>
              <progress max={+target} value={Math.max(0, value)} />
              <p>
                {fmt((100 * value) / target)}% of {fmt(+target, y)} target
              </p>
            </>
          ) : (
            <p>Enter a positive target.</p>
          ))}
      </div>
    );
  if (type === "Slicer")
    return (
      <div className="options">
        {[...new Set(rows.map((r) => cell(r, x)))].slice(0, 100).map((k) => (
          <button key={k} onClick={() => apply?.({ [x]: [k] })}>
            {k}
          </button>
        ))}
        <sub>First 100 values · Select on dashboard to filter</sub>
      </div>
    );
  if (["Table", "Matrix", "Narrative"].includes(type)) {
    const groups = group(rows, x, y).sort((a, b) => b[1] - a[1]);
    if (type === "Narrative")
      return (
        <p className="story">
          Across {rows.length.toLocaleString()} records, {y || "record count"}{" "}
          totals <b>{fmt(value, y)}</b>. Of {groups.length} groups in {x},{" "}
          <b>{groups[0]?.[0]}</b> leads with {fmt(groups[0]?.[1] || 0, y)}. The
          lowest total is {fmt(groups.at(-1)?.[1] || 0, y)} for{" "}
          {groups.at(-1)?.[0]}.
        </p>
      );
    const cols =
      type === "Matrix"
        ? [...new Set(rows.map((r) => cell(r, z)))].slice(0, 12)
        : [];
    const by = Map.groupBy(rows, (r) => cell(r, x));
    return (
      <>
        <div className="table" style={{ maxHeight: 290 }}>
          <table>
            <thead>
              <tr>
                <th>{x}</th>
                {cols.map((k) => (
                  <th key={k}>{k}</th>
                ))}
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {groups.slice(0, 100).map(([k, v]) => {
                const vals = new Map(group(by.get(k) || [], z, y));
                return (
                  <tr key={k}>
                    {[
                      <td key="k">{k}</td>,
                      ...cols.map((l, i) => (
                        <td key={i}>{fmt(vals.get(l) || 0, y)}</td>
                      )),
                      <td key="v">{fmt(v, y)}</td>,
                    ]}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <sub>
          Up to 100 groups{cols.length ? " and 12 split columns" : ""} · Totals
          include all rows
        </sub>
      </>
    );
  }
  return (
    <React.Suspense fallback={<p>Loading chart…</p>}>
      <DarkMode.Consumer>
        {(dark) => <Advanced rows={rows} spec={spec} dark={dark} />}
      </DarkMode.Consumer>
    </React.Suspense>
  );
}

function Original({ spec, rows }) {
  const ref = useRef(),
    [note, N] = useState("");
  useEffect(() => {
    const el = ref.current;
    let cancel = false,
      lib,
      observer;
    const { type, x, y, z } = spec;
    async function draw() {
      lib = (await import("plotly.js-basic-dist-min")).default;
      if (cancel) return;
      let traces = [],
        note = "",
        layout = {
          xaxis: { automargin: true },
          yaxis: { automargin: true },
          showlegend: false,
        };
      const values = (r) => (y ? +r[y] : 1);
      if (["Scatter", "Bubble"].includes(type)) {
        const valid = rows.filter(
          (r) =>
            r[x] != null &&
            r[y] != null &&
            (type === "Scatter" || r[z] != null),
        );
        const stride = Math.ceil(valid.length / 2500),
          pts = valid.filter((_, i) => i % stride === 0);
        if (!pts.length) return N("No complete observations in this period.");
        if (stride > 1)
          note = "Showing " + pts.length + " of " + valid.length + " points";
        const max = Math.max(1, ...pts.map((r) => Math.abs(r[z] || 0)));
        traces = [
          {
            type: "scatter",
            mode: "markers",
            x: pts.map((r) => r[x]),
            y: pts.map(values),
            marker: {
              opacity: 0.55,
              color: colors[0],
              size:
                type === "Scatter"
                  ? 7
                  : pts.map((r) => 5 + 28 * Math.sqrt(Math.abs(r[z]) / max)),
            },
          },
        ];
      } else if (type === "Histogram") {
        const a = rows.filter((r) => r[y] != null).map(values);
        if (!a.length) return N("No values in this period.");
        const lo = Math.min(...a),
          hi = Math.max(...a),
          step = (hi - lo) / 18 || 1,
          bins = Array(hi === lo ? 1 : 18).fill(0);
        a.forEach((v) => bins[Math.min(17, Math.floor((v - lo) / step))]++);
        traces = [
          {
            type: "bar",
            x: bins.map((_, i) => (hi === lo ? lo : lo + (i + 0.5) * step)),
            y: bins,
            marker: { color: colors[0] },
            text: bins.map(
              (_, i) =>
                fmt(lo + i * step, y) + " – " + fmt(lo + (i + 1) * step, y),
            ),
            hovertemplate: "%{text}<br>%{y} records<extra></extra>",
          },
        ];
        layout.bargap = 0.04;
      } else {
        const trend = ["Line", "Area", "Stacked"].includes(type);
        let groups = group(rows, x, y);
        groups.sort(
          trend
            ? (a, b) => a[0].localeCompare(b[0], undefined, { numeric: true })
            : (a, b) => b[1] - a[1],
        );
        const limit = trend ? 1000 : type === "Pie" ? 6 : 10;
        if (groups.length > limit) {
          note = trend ? "First 1,000 groups" : "Top " + limit + " groups";
          const rest = groups.slice(limit);
          groups = groups.slice(0, limit);
          if (type === "Pie") {
            groups.push(["Other", rest.reduce((s, g) => s + g[1], 0)]);
            note += " plus remaining values";
          }
        }
        const labels = groups.map((g) => g[0]),
          v = groups.map((g) => g[1]);
        if (type === "Pie") {
          if (v.some((n) => n < 0) || !v.some((n) => n > 0))
            return N(
              "Pie charts require nonnegative totals. Choose Columns for signed values.",
            );
          traces = [
            {
              type: "pie",
              labels,
              values: v,
              marker: { colors },
              textinfo: "label+percent",
              sort: false,
              automargin: true,
            },
          ];
        } else if (type === "Stacked") {
          const series = Array.from(
            Map.groupBy(rows, (r) => String(r[z] ?? "Unknown")),
          ).sort((a, b) => b[1].length - a[1].length);
          if (series.length > 6)
            series.splice(5, series.length - 5, [
              "Other",
              series.slice(5).flatMap((g) => g[1]),
            ]);
          traces = series.map(([name, a], i) => {
            const totals = new Map(group(a, x, y));
            return {
              name,
              type: "bar",
              x: labels,
              y: labels.map((l) => totals.get(l) || 0),
              marker: { color: colors[i] },
            };
          });
          Object.assign(layout, {
            barmode: "relative",
            showlegend: true,
            legend: { orientation: "h", y: -0.25 },
          });
        } else if (trend)
          traces = [
            {
              type: "scatter",
              mode: labels.length === 1 ? "markers" : "lines",
              x: labels,
              y: v,
              line: { color: colors[0] },
              fill: type === "Area" ? "tozeroy" : "none",
            },
          ];
        else {
          const h = type === "Ranking";
          traces = [
            {
              type: "bar",
              orientation: h ? "h" : "v",
              x: h ? v : labels,
              y: h ? labels : v,
              marker: { color: colors[0] },
            },
          ];
          if (h)
            layout.yaxis = {
              type: "category",
              autorange: "reversed",
              automargin: true,
            };
          else layout.xaxis.type = "category";
        }
      }
      N(note);
      await lib.newPlot(
        el,
        traces,
        {
          ...layout,
          autosize: true,
          margin: { t: 15, l: 45, b: 45, r: 22 },
          font: { family: "DM Sans Variable", color: "#526071", size: 11 },
          colorway: colors,
        },
        { displayModeBar: false, scrollZoom: false },
      );
      if (!cancel) {
        observer = new ResizeObserver(() => lib.Plots.resize(el));
        observer.observe(el);
      }
    }
    draw().catch(() => {
      if (!cancel) N("Unable to render this chart. Try different fields.");
    });
    return () => {
      cancel = true;
      observer?.disconnect();
      if (lib && el.data) lib.purge(el);
    };
  }, [spec, rows]);
  return (
    <>
      <div className="plotlyCanvas" ref={ref} />
      <sub>{note}</sub>
    </>
  );
}
function visualTitle({ type, x, y, z }) {
  const measure = y || "Records";
  if (type === "Slicer") return "Filter by " + x;
  if (["Gauge", "Card", "KPI"].includes(type)) return measure + " · " + type;
  if (dual.includes(type)) return measure + " and " + z + " by " + x;
  if (splitTypes.includes(type)) return measure + " by " + x + " and " + z;
  return type === "Histogram"
    ? measure + " distribution"
    : measure +
        " by " +
        x +
        (type === "Stacked"
          ? " · " + z
          : type === "Bubble"
            ? " · size by |" + z + "|"
            : "");
}
function Builder({ initial, nums, dims, date, cats, rows, save }) {
  const [s, S] = useState(initial);
  const { type, x, y, z } = s,
    points = ["Scatter", "Bubble"].includes(type);
  const [query, search] = useState("");
  const list = Object.keys(catalog).filter((t) =>
    ["Histogram", "Box plot"].includes(t)
      ? nums.length
      : ["Scatter", "Bubble", "Stacked combo", ...dual].includes(t)
        ? nums.length >= 2
        : !splitTypes.includes(t) || dims.length >= 2,
  );
  function choose(t) {
    let a = ["Scatter", "Bubble"].includes(t)
      ? nums.find((n) => n !== y)
      : t.includes("map")
        ? dims.find((n) => /country|nation/i.test(n)) || dims[0]
        : [...Object.keys(families.Trend), "Stacked", "Waterfall"].includes(t)
          ? date || dims[0]
          : dims[0];
    S({
      ...s,
      type: t,
      line: nums.find((n) => n !== y) || y,
      target:
        s.target ??
        Math.max(1, Math.round((y ? sum(rows, y) : rows.length) * 1.2)),
      x: a,
      z:
        t === "Bubble" || dual.includes(t)
          ? nums.find((n) => n !== a && n !== y) || y
          : cats.find((n) => n !== a) || dims.find((n) => n !== a),
    });
  }
  function field(label, key, options) {
    return (
      <label>
        {label}
        <Select
          list={options}
          value={s[key]}
          onChange={(v) => S({ ...s, [key]: v })}
        />
      </label>
    );
  }
  return (
    <>
      <div className="studio">
        <div className="picker">
          <input
            placeholder="Search visuals"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          <div className="gallery">
            {Object.entries(families).map(([family, icons]) => {
              const matches = Object.keys(icons).filter(
                (t) =>
                  list.includes(t) &&
                  (family + " " + t)
                    .toLowerCase()
                    .includes(query.toLowerCase()),
              );
              return matches.length ? (
                <div key={family}>
                  <small>{family}</small>
                  {matches.map((t) => {
                    const Icon = icons[t];
                    return (
                      <button
                        key={t}
                        className={type === t ? "active" : ""}
                        onClick={() => choose(t)}
                      >
                        <Icon />
                        {t}
                        {type === t && <Check />}
                      </button>
                    );
                  })}
                </div>
              ) : null;
            })}
            <p>Showing compatible visuals for this dataset.</p>
          </div>
        </div>
        <div className="stage">
          <h2>{type}</h2>
          <div className="fields">
            {!["Histogram", "Gauge", "Card", "KPI"].includes(type) &&
              field(
                type.includes("map")
                  ? "Country"
                  : points
                    ? "X axis"
                    : "Group by",
                "x",
                points ? nums : dims,
              )}
            {type === "Slicer"
              ? null
              : nums.length
                ? field(
                    points
                      ? "Y axis"
                      : ["Histogram", "Box plot"].includes(type)
                        ? "Values"
                        : "Sum of",
                    "y",
                    nums,
                  )
                : "Counting records"}
            {splitTypes.includes(type) && field("Split by", "z", dims)}
            {type === "Stacked combo" && field("Line value", "line", nums)}
            {dual.includes(type) && field("Line value", "z", nums)}
            {["Gauge", "KPI"].includes(type) && (
              <label>
                Target
                <input
                  type="number"
                  min="0"
                  value={s.target}
                  onChange={(e) => S({ ...s, target: e.target.value })}
                />
              </label>
            )}
            {type === "Bubble" && field("Size by", "z", nums)}
          </div>
          <Visual spec={s} rows={rows} />
        </div>
      </div>
      <button className="primary" onClick={() => save(s)}>
        <Check />
        {s.id ? "Save changes" : "Add to dashboard"}
      </button>
    </>
  );
}

import {
  Filter,
  Calculator,
  Save,
  Bookmark,
  Combine,
  FolderOpen,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
function localReport(action, key, value) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("InsightIQ", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("reports");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result,
        tx = db.transaction("reports", "readwrite"),
        s = tx.objectStore("reports");
      const result =
        action === "list"
          ? s.getAllKeys()
          : action === "read"
            ? s.get(key)
            : action === "save"
              ? s.put(value, key)
              : s.delete(key);
      tx.oncomplete = () => {
        db.close();
        resolve(result.result);
      };
      tx.onabort = () => reject(tx.error);
    };
  });
}
function Library({ snapshot, restore }) {
  const [names, setNames] = useState([]),
    [msg, status] = useState(""),
    [title, setTitle] = useState(snapshot.db.name);
  async function run(action, key) {
    try {
      if (action === "read") {
        const data = await localReport(action, key);
        if (!data) throw Error();
        return restore(data);
      }
      if (action !== "list") {
        if (
          (action === "delete" || names.includes(key)) &&
          !confirm((action === "delete" ? "Delete " : "Replace ") + key + "?")
        )
          return;
        await localReport(action, key, snapshot);
        status(
          action === "save" ? "Saved on this browser." : "Report removed.",
        );
      }
      setNames(await localReport("list"));
    } catch {
      status(
        "Browser storage unavailable. Check free space and site permissions.",
      );
    }
  }
  useEffect(() => {
    run("list");
  }, []);
  return (
    <>
      <p>
        Save a copy of the dataset, filters, measures and charts in this
        browser. Opening a report replaces your working copy.
      </p>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          run("save", title.trim());
        }}
      >
        <input
          aria-label="Report name"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <button disabled={!title.trim()} className="primary">
          <Save />
          Save report
        </button>
      </form>
      <p role="status">{msg}</p>
      {names.map((k) => (
        <div className="row" key={k}>
          <button onClick={() => run("read", k)}>
            <FolderOpen />
            {k}
          </button>
          <button aria-label={"Delete " + k} onClick={() => run("delete", k)}>
            <X />
          </button>
        </div>
      ))}
    </>
  );
}
const cell = (r, k) => String(r[k] ?? "(Blank)");
function Slicer({ dims, rows, apply }) {
  const [field, set] = useState(dims[0]),
    [search, find] = useState(""),
    [selected, pick] = useState([]);
  const options = [...new Set(rows.map((r) => cell(r, field)))]
    .sort()
    .filter((v) => v.toLowerCase().includes(search.toLowerCase()));
  return (
    <>
      <label>
        Field
        <Select
          list={dims}
          value={field}
          onChange={(v) => {
            set(v);
            pick([]);
            find("");
          }}
        />
      </label>
      <input
        placeholder="Search values"
        value={search}
        onChange={(e) => find(e.target.value)}
      />
      <div className="options">
        {options.slice(0, 150).map((v) => (
          <label key={v}>
            <input
              type="checkbox"
              checked={selected.includes(v)}
              onChange={() =>
                pick(
                  selected.includes(v)
                    ? selected.filter((x) => x !== v)
                    : [...selected, v],
                )
              }
            />
            {v}
          </label>
        ))}
      </div>
      <sub>
        {options.length > 150 ? "First 150 matches · " : ""}
        {selected.length} selected
      </sub>
      <button
        className="primary"
        disabled={!selected.length}
        onClick={() => apply(field, selected)}
      >
        Apply filter
      </button>
    </>
  );
}
function calculate(rows, { op, a, b }) {
  const vals = rows.map((r) => r[a]).filter((v) => v != null);
  if (op === "Distinct count") return new Set(vals).size;
  if (op === "Count") return vals.length;
  if (!vals.length) return null;
  if (op === "Minimum") return Math.min(...vals);
  if (op === "Maximum") return Math.max(...vals);
  if (op === "Average") return sum(rows, a) / vals.length;
  if (op === "Ratio %")
    return sum(rows, b) ? (100 * sum(rows, a)) / sum(rows, b) : null;
  if (op === "Difference") return sum(rows, a) - sum(rows, b);
  return sum(rows, a);
}
function Measure({ nums, dims, save }) {
  const [op, O] = useState(nums.length ? "Sum" : "Count"),
    [a, A] = useState(nums[0] || dims[0]),
    [b, B] = useState(nums[1] || nums[0]),
    [label, L] = useState("");
  const pair = ["Ratio %", "Difference"].includes(op);
  return (
    <>
      <input
        placeholder="Measure name"
        value={label}
        onChange={(e) => L(e.target.value)}
      />
      <label>
        Calculation
        <Select
          value={op}
          list={[
            "Count",
            "Distinct count",
            ...(nums.length
              ? [
                  "Sum",
                  "Average",
                  "Minimum",
                  "Maximum",
                  "Ratio %",
                  "Difference",
                ]
              : []),
          ]}
          onChange={(v) => {
            O(v);
            A(nums[0] || dims[0]);
          }}
        />
      </label>
      <label>
        {pair ? "Sum of" : "Field"}
        <Select
          value={a}
          list={op.includes("ount") ? dims : nums}
          onChange={A}
        />
      </label>
      {pair && (
        <label>
          {op === "Ratio %" ? "Divided by sum of" : "Minus sum of"}
          <Select value={b} list={nums} onChange={B} />
        </label>
      )}
      <button
        className="primary"
        onClick={() =>
          save({
            op,
            a,
            b,
            label: label.trim() || op + " · " + a + (pair ? " / " + b : ""),
          })
        }
      >
        Create measure
      </button>
    </>
  );
}
function Measures({ items, rows, remove }) {
  return items.length ? (
    <div className="measures">
      {items.map((s, i) => {
        const value = calculate(rows, s);
        return (
          <article key={i}>
            <div className="row">
              {s.label}
              <div className="spacer" />
              {remove && (
                <button
                  className="bare"
                  aria-label="Remove measure"
                  onClick={() => remove(i)}
                >
                  <X />
                </button>
              )}
            </div>
            <strong>
              {value == null
                ? "—"
                : fmt(
                    value,
                    ["Count", "Distinct count", "Ratio %"].includes(s.op)
                      ? ""
                      : s.a,
                  ) + (s.op === "Ratio %" ? "%" : "")}
            </strong>
            <sub>
              {s.op} · {s.a}
              {["Ratio %", "Difference"].includes(s.op) ? " and " + s.b : ""}
            </sub>
          </article>
        );
      })}
    </div>
  ) : null;
}
function Pivot({ rows, dims, nums, measures, drill }) {
  const [x, X] = useState(dims[0]),
    [y, Y] = useState(dims[1] || dims[0]),
    [idx, I] = useState(0);
  const choices = [
      ...nums.map((a) => ({ op: "Sum", a, label: "Sum of " + a })),
      ...measures,
    ],
    s = choices[idx];
  const cols = [...new Set(rows.map((r) => cell(r, y)))].sort(),
    groups = Array.from(Map.groupBy(rows, (r) => cell(r, x)));
  if (!s) choices.push({ label: "Records" });
  const val = (a) => (s ? calculate(a, s) : a.length);
  const max = Math.max(
    1,
    ...groups.slice(0, 100).map(([, a]) => Math.abs(val(a))),
  );
  function tile(a, filters) {
    const v = val(a);
    return (
      <td>
        <button
          disabled={!a.length}
          style={{
            background:
              v < 0
                ? "var(--negative, #ffe5df)"
                : "rgba(0,158,130," +
                  Math.min(0.45, 0.03 + (0.36 * Math.abs(v)) / max) +
                  ")",
          }}
          onClick={() => drill(filters)}
        >
          {v == null ? "—" : fmt(v) + (s?.op === "Ratio %" ? "%" : "")}
        </button>
      </td>
    );
  }
  return (
    <>
      <div className="row">
        <label>
          Rows
          <Select list={dims} value={x} onChange={X} />
        </label>
        <label>
          Columns
          <Select list={dims} value={y} onChange={Y} />
        </label>
        <label>
          Values
          <select value={idx} onChange={(e) => I(+e.target.value)}>
            {choices.map((o, i) => (
              <option key={i} value={i}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p>
        Select a value to filter the dashboard. Showing up to 100 rows and 20
        columns. Totals include all groups.
      </p>
      <div className="table">
        <table>
          <thead>
            <tr>
              <th>{x}</th>
              {cols.slice(0, 20).map((k) => (
                <th key={k}>{k}</th>
              ))}
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {groups.slice(0, 100).map(([k, a]) => {
              const split = Map.groupBy(a, (r) => cell(r, y));
              return (
                <tr key={k}>
                  <th>{k}</th>
                  {cols.slice(0, 20).map((l) => (
                    <React.Fragment key={l}>
                      {tile(split.get(l) || [], { [x]: [k], [y]: [l] })}
                    </React.Fragment>
                  ))}
                  {tile(a, { [x]: [k] })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
function CombineData({ db, done }) {
  const [right, R] = useState(),
    [leftKey, L] = useState(db.stats[0].name),
    [key, K] = useState(""),
    [msg, Q] = useState(""),
    [mode, T] = useState("Left join");
  const fields = db.stats.map((s) => s.name),
    other = right?.stats.map((s) => s.name) || [];
  async function read(file) {
    R(null);
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    Q("Reading…");
    try {
      const result = await api("import", fd);
      R(result);
      K(result.stats[0].name);
      Q("");
    } catch (e) {
      Q(e.message);
    }
  }
  async function merge() {
    try {
      let result;
      if (mode === "Append rows") {
        if (
          fields.length !== other.length ||
          fields.some((k) => !other.includes(k))
        )
          return Q("Append requires matching column names.");
        result = db.rows.concat(right.rows);
      } else {
        const map = new Map();
        for (const r of right.rows) {
          if (r[key] == null || map.has(String(r[key])))
            return Q("Choose a unique lookup key without blanks.");
          map.set(String(r[key]), r);
        }
        const extra = other.filter((k) => k !== key);
        if (extra.some((k) => fields.includes("Lookup." + k)))
          return Q(
            "A lookup column already exists. Rename the incoming column first.",
          );
        result = db.rows.flatMap((r) => {
          const match = r[leftKey] == null ? null : map.get(String(r[leftKey]));
          if (!match && mode === "Inner join") return [];
          return [
            {
              ...r,
              ...Object.fromEntries(
                extra.map((k) => ["Lookup." + k, match?.[k] ?? null]),
              ),
            },
          ];
        });
      }
      if (!result.length || result.length > 50000)
        return Q("Result must contain 1 to 50,000 rows.");
      Q("Profiling…");
      done({
        ...(await api("profile", result)),
        name: db.name + " · combined",
      });
    } catch (e) {
      Q(e.message);
    }
  }
  return (
    <>
      <p>
        Combine the full working dataset with another CSV or Excel file. Save a
        report first to keep the original.
      </p>
      <input
        type="file"
        accept=".csv,.xlsx,.xls"
        onChange={(e) => read(e.target.files[0])}
      />
      {right && (
        <>
          <label>
            Operation
            <Select
              list={["Left join", "Inner join", "Append rows"]}
              value={mode}
              onChange={T}
            />
          </label>
          {mode !== "Append rows" && (
            <>
              <label>
                Current key
                <Select list={fields} value={leftKey} onChange={L} />
              </label>
              <label>
                Unique lookup key
                <Select list={other} value={key} onChange={K} />
              </label>
            </>
          )}
          <button className="primary" onClick={merge}>
            Combine tables
          </button>
        </>
      )}
      <p>{msg}</p>
    </>
  );
}

function Details({ rows, fields }) {
  const [q, Q] = useState(""),
    [page, P] = useState(0),
    [sort, S] = useState(""),
    [dir, D] = useState(1);
  const data = q
    ? rows.filter((r) =>
        fields.some((k) => cell(r, k).toLowerCase().includes(q.toLowerCase())),
      )
    : rows;
  const list = sort
    ? data
        .slice()
        .sort(
          (a, b) =>
            dir *
            (typeof a[sort] === "number" && typeof b[sort] === "number"
              ? a[sort] - b[sort]
              : cell(a, sort).localeCompare(cell(b, sort))),
        )
    : data;
  return (
    <>
      <div className="row">
        <input
          placeholder="Search records"
          value={q}
          onChange={(e) => {
            Q(e.target.value);
            P(0);
          }}
        />
        <button disabled={!page} onClick={() => P(page - 1)}>
          Previous
        </button>
        {list.length ? page * 50 + 1 : 0}–
        {Math.min(list.length, page * 50 + 50)} of {list.length}
        <button
          disabled={(page + 1) * 50 >= list.length}
          onClick={() => P(page + 1)}
        >
          Next
        </button>
      </div>
      <div className="table">
        <table>
          <thead>
            <tr>
              {fields.map((k) => (
                <th key={k}>
                  <button
                    className="bare"
                    onClick={() => {
                      S(k);
                      D(sort === k ? -dir : 1);
                      P(0);
                    }}
                  >
                    {k}
                    {sort === k && (dir === 1 ? " ↑" : " ↓")}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {list.slice(page * 50, page * 50 + 50).map((r, i) => (
              <tr key={i}>
                {fields.map((k) => (
                  <td key={k}>{cell(r, k)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
function Column({ db, nums, date, done }) {
  const fields = db.stats.map((s) => s.name);
  const [a, A] = useState(nums[0] || fields[0]),
    [b, B] = useState(nums[1] || nums[0]),
    [op, O] = useState(nums.length ? "Subtract" : "Trim"),
    [name, N] = useState(""),
    [msg, Q] = useState("");
  const math = ["Add", "Subtract", "Multiply", "Divide"],
    times = ["Year", "Quarter", "Month"],
    calc = math.includes(op);
  function derive(r) {
    if (times.includes(op))
      return !r[date]
        ? null
        : op === "Month"
          ? r[date].slice(0, 7)
          : r[date].slice(0, 4) +
            (op === "Quarter"
              ? " Q" + Math.ceil(+r[date].slice(5, 7) / 3)
              : "");
    if (r[a] == null) return null;
    if (!calc)
      return op === "Trim" ? String(r[a]).trim() : String(r[a]).toUpperCase();
    if (r[b] == null) return null;
    return op === "Add"
      ? r[a] + r[b]
      : op === "Subtract"
        ? r[a] - r[b]
        : op === "Multiply"
          ? r[a] * r[b]
          : r[b]
            ? r[a] / r[b]
            : null;
  }
  async function submit() {
    if (!name.trim() || fields.includes(name.trim()))
      return Q("Choose a new column name.");
    Q("Calculating…");
    try {
      done({
        ...(await api(
          "profile",
          db.rows.map((r) => ({ ...r, [name.trim()]: derive(r) })),
        )),
        name: db.name,
      });
    } catch (e) {
      Q(e.message);
    }
  }
  return (
    <>
      <p>
        Create a column across all rows. Blank inputs and division by zero
        produce blanks.
      </p>
      <input
        placeholder="Column name"
        value={name}
        onChange={(e) => N(e.target.value)}
      />
      <label>
        Operation
        <Select
          list={[
            ...(nums.length ? math : []),
            "Trim",
            "Uppercase",
            ...(date ? times : []),
          ]}
          value={op}
          onChange={(v) => {
            O(v);
            A(nums[0] || fields[0]);
          }}
        />
      </label>
      {times.includes(op) ? (
        <p>From {date}</p>
      ) : (
        <label>
          Source
          <Select list={calc ? nums : fields} value={a} onChange={A} />
        </label>
      )}
      {calc && (
        <label>
          Second field
          <Select list={nums} value={b} onChange={B} />
        </label>
      )}
      <p>
        First values ·{" "}
        {db.rows
          .slice(0, 4)
          .map((r) => derive(r) ?? "—")
          .join(", ")}
      </p>
      <button className="primary" onClick={submit}>
        Create column
      </button>
      <sub>{msg}</sub>
    </>
  );
}

function Panel({ id, label, sizes, commit, span, children }) {
  const ref = useRef(),
    drag = useRef();
  const paired = id === "trend" || id === "breakdown",
    right = id === "breakdown";
  const [preview, setPreview] = useState(null);
  const original = {
    width: paired ? (right ? 4 : 8) : span,
    height: paired ? 244 : 300,
  };
  const stored = {
    width: paired
      ? right
        ? 12 - (sizes.split ?? 8)
        : (sizes.split ?? 8)
      : (sizes[id]?.width ?? span),
    height: sizes[id]?.height ?? original.height,
  };
  const size = preview || stored;
  const narrow = () => matchMedia("(max-width:980px)").matches;
  function normalize(w, h) {
    return {
      width: Math.max(4, Math.min(paired ? 8 : 12, Math.round(w))),
      height: Math.max(160, Math.min(850, Math.round(h))),
    };
  }
  function resize(next, save = false) {
    if (paired)
      ref.current.parentElement.style.setProperty(
        "--split",
        right ? 12 - next.width : next.width,
      );
    setPreview(save ? null : next);
    if (save)
      commit((prev) => ({
        ...prev,
        [id]: next,
        ...(paired ? { split: right ? 12 - next.width : next.width } : {}),
      }));
  }
  function start(e) {
    if (e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const grid = ref.current.parentElement;
    drag.current = {
      x: e.clientX,
      y: e.clientY,
      step:
        (grid.clientWidth + parseFloat(getComputedStyle(grid).columnGap)) / 12,
      stored,
    };
    setPreview(stored);
  }
  function move(e, save = false) {
    const d = drag.current;
    if (!d) return;
    const change = narrow()
      ? 0
      : ((e.clientX - d.x) / d.step) * (right ? -1 : 1);
    resize(
      normalize(d.stored.width + change, d.stored.height + e.clientY - d.y),
      save,
    );
    if (save) drag.current = null;
  }
  function key(e) {
    const step = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowDown: [0, 24],
      ArrowUp: [0, -24],
    }[e.key];
    if (e.key === "Home") {
      e.preventDefault();
      resize(original, true);
    }
    if (!step) return;
    e.preventDefault();
    resize(
      normalize(
        size.width + (narrow() ? 0 : step[0] * (right ? -1 : 1)),
        size.height + step[1],
      ),
      true,
    );
  }
  return (
    <article
      ref={ref}
      className={
        "panel " + (right ? "second " : "") + (preview ? "resizing" : "")
      }
      style={{ "--span": size.width, "--plotHeight": size.height + "px" }}
    >
      {children}
      <button
        className="grip"
        aria-label={"Resize " + label}
        title="Drag or use arrow keys to resize. Double-click or press Home to reset."
        onPointerDown={start}
        onPointerMove={(e) => move(e)}
        onPointerUp={(e) => move(e, true)}
        onPointerCancel={() => {
          drag.current = null;
          resize(stored, true);
        }}
        onDoubleClick={() => resize(original, true)}
        onKeyDown={key}
      >
        <svg width="16" height="16" viewBox="0 0 16 16">
          <path
            d="M3 13L13 3M9 13L13 9"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </button>
      {preview && (
        <output>
          {narrow() ? 12 : size.width}/12 · {size.height}px
        </output>
      )}
    </article>
  );
}

const DarkMode = React.createContext(false);
import Impute from "./Impute.jsx";
function App() {
  const [lastFill, setLastFill] = useState(null);

  const [file, setFile] = useState(null),
    [creating, setCreating] = useState(false);
  useEffect(
    () => () => {
      if (file) setTimeout(() => URL.revokeObjectURL(file.url), 60000);
    },
    [file],
  );
  function offer(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    setFile({ url, filename });
    M("");
  }
  async function downloadPDF() {
    setCreating(true);
    E("");
    try {
      const { makePDF } = await import("./pdf.js");
      const title = pages[page];
      const blob = await makePDF({
        title,
        summary: [
          name,
          scopeLabel,
          scope.length.toLocaleString() + " rows",
        ].join(" · "),
      });
      offer(blob, "Alma-" + title + ".pdf");
    } catch (e) {
      console.error(e);
      open("Export");
      E(
        "PDF generation failed. Use Print current view and choose Save as PDF.",
      );
    } finally {
      setCreating(false);
    }
  }

  const [dark, setDark] = useState(
    document.documentElement.dataset.theme === "dark",
  );
  function toggleTheme() {
    const next = dark ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    setDark(!dark);
    try {
      localStorage.setItem("alma.theme", next);
    } catch {}
  }
  const switchLabel = dark ? "Switch to light mode" : "Switch to dark mode";

  const [sizes, setSizes] = useState({});
  const [filters, setFilters] = useState({}),
    [measures, setMeasures] = useState([]),
    [marks, setMarks] = useState([]);
  function restore(v) {
    setSizes(v.sizes || {});
    setFilters(v.filters);
    B(v.days);
    K(v.metric);
    C(v.cat);
    F(v.hidden);
    T(v.bars);
    setVisuals(v.visuals);
    A("");
    M("");
    P(0);
  }
  function filter(f) {
    setFilters({ ...filters, ...f });
    M("");
    A("");
    P(0);
  }

  const [visuals, setVisuals] = useState([]),
    [draft, setDraft] = useState(null);

  const [db, D] = useState(),
    [page, P] = useState(0),
    [modal, M] = useState(""),
    [days, B] = useState(30),
    [metric, K] = useState(""),
    [cat, C] = useState(""),
    [hidden, F] = useState([]),
    [collapsed, W] = useState(innerWidth < 800),
    [error, E] = useState(""),
    [q, Q] = useState(""),
    [answer, A] = useState(""),
    [all, L] = useState(false),
    [bars, T] = useState(false),
    [busy, U] = useState(false);
  async function load(path, name, data) {
    U(true);
    E("");
    try {
      const d = await api(path, data);
      D({ ...d, name });
      setFilters({});
      setMeasures([]);
      setMarks([]);
      M("");
      P(0);
      K("");
      C("");
      F(
        d.stats
          .filter(
            (s) =>
              s.type === "Number" &&
              !/(^|[ _-])(id|zip|postcode|year)$/i.test(s.name),
          )
          .slice(4)
          .map((s) => s.name),
      );
      B(path === "sample" ? 30 : 0);
      A("");
      Q("");
      T(false);
      setVisuals([]);
      setSizes({});
    } catch (e) {
      E(e.message);
    } finally {
      U(false);
    }
  }
  useEffect(() => {
    load("sample", "Retail sales");
  }, []);
  const view = { sizes, filters, days, metric, cat, hidden, bars, visuals };
  if (!db) return <article>{error || "Loading Alma…"}</article>;
  const { stats, rows, name, duplicates } = db,
    nums = stats
      .filter(
        (s) =>
          s.type === "Number" &&
          !/(^|[ _-])(id|zip|postcode|year)$/i.test(s.name),
      )
      .map((s) => s.name),
    date = stats.find((s) => s.type === "Date")?.name,
    cats = stats
      .filter((s) => s.type === "Text")
      .sort((a, b) => a.unique - b.unique)
      .map((s) => s.name);
  const dims = [...cats, ...nums, date].filter(Boolean),
    c = cat || dims[0],
    m = metric || nums[0],
    dates = date
      ? [...new Set(rows.map((r) => r[date]).filter(Boolean))].sort()
      : [],
    last = dates.at(-1),
    age = (r) => (Date.parse(last) - Date.parse(r[date])) / 86400000;
  const tests = Object.entries(filters).map(([k, v]) => [k, new Set(v)]);
  const filtered = tests.length
    ? rows.filter((r) => tests.every(([k, v]) => v.has(cell(r, k))))
    : rows;
  const current =
      days && last ? filtered.filter((r) => age(r) < days) : filtered,
    prev =
      days && last
        ? filtered.filter((r) => age(r) >= days && age(r) < days * 2)
        : [];
  const series = (a, n) =>
    date
      ? group(
          a.filter((r) => r[date]),
          date,
          n,
        ).sort((a, b) => a[0].localeCompare(b[0]))
      : a.slice(0, 100).map((r, i) => ["" + (i + 1), n ? +r[n] : 1]);
  const data = series(current, m),
    old = series(prev, m),
    total = m ? sum(current, m) : current.length;
  const parts = group(current, c, m).sort((a, b) => b[1] - a[1]),
    pie = parts.slice(0, 5);
  if (parts.length > 5)
    pie.push(["Other", parts.slice(5).reduce((a, b) => a + b[1], 0)]);
  const peak = data.reduce((a, b) => (a[1] > b[1] ? a : b), ["", -Infinity]),
    out = stats.reduce((s, v) => s + (v.outliers || 0), 0),
    miss = sum(stats, "missing");
  const insights = [
    (parts[0]?.[0] || "No data") +
      " leads " +
      c.toLowerCase() +
      " with " +
      fmt(parts[0]?.[1] || 0, m) +
      " in " +
      (m || "records").toLowerCase() +
      ".",
    data.length
      ? (m || "Volume") +
        " peaked at " +
        fmt(peak[1], m) +
        (date ? " on " + dateStr(peak[0]) : " at row " + peak[0]) +
        "."
      : "No dated records.",
    miss +
      " missing values and " +
      duplicates +
      " duplicate rows detected across the dataset.",
    out + " values fall outside the standard interquartile range fences.",
  ];
  function open(s) {
    M(s);
    E("");
  }
  function ask(query) {
    Q(query);
    const lower = query.toLowerCase(),
      has = (k) => lower.includes(k.toLowerCase()),
      field = nums.find(has),
      by = cats.concat(date || []).find(has);
    const agg = (a) => {
      const v = a.map((r) => r[field]).filter((v) => v != null);
      return !field || /count|how many/.test(lower)
        ? field
          ? v.length
          : a.length
        : /average|mean|avg/.test(lower)
          ? sum(a, field) / (v.length || 1)
          : /highest|max/.test(lower)
            ? Math.max(...v)
            : /lowest|min/.test(lower)
              ? Math.min(...v)
              : sum(a, field);
    };
    A(
      !field && !by && !/count|rows|records/.test(lower)
        ? "Include a column name and an operation such as sum, average, minimum or maximum."
        : (field || "Rows") +
            " · " +
            (by
              ? Array.from(
                  Map.groupBy(current, (r) => r[by]),
                  ([k, a]) => [k, agg(a)],
                )
                  .sort((a, b) => b[1] - a[1])
                  .slice(0, 20)
                  .map(([k, v]) => k + " — " + fmt(v, field))
                  .join("\n")
              : fmt(agg(current), field)),
    );
  }
  function clean(e) {
    e.preventDefault();
    const f = new FormData(e.target),
      seen = new Set(),
      a = [];
    for (const row of rows) {
      const r = { ...row };
      if (f.has("missing") && Object.values(r).includes(null)) continue;
      if (f.has("out"))
        for (const s of stats)
          if (s.outliers && r[s.name] != null)
            r[s.name] = Math.min(s.high, Math.max(s.low, r[s.name]));
      const key = JSON.stringify(r);
      if (f.has("dup") && seen.has(key)) continue;
      seen.add(key);
      a.push(r);
    }
    load("profile", name + " · cleaned", a);
  }
  const metrics = nums.length ? nums : ["Rows"],
    range =
      last && days
        ? dateStr(data[0]?.[0] || last) +
          " – " +
          dateStr(last) +
          ", " +
          last.slice(0, 4)
        : "All records";
  const scopedPage = [0, 4].includes(page);
  const scope = scopedPage ? current : rows;
  const scopeLabel = scopedPage
    ? [
        days && last ? range : "All dates",
        ...Object.entries(filters).map(
          ([field, values]) =>
            field +
            " = " +
            (values.length > 8
              ? values.length + " selected"
              : values.join(", ")),
        ),
      ].join(" · ")
    : "Full dataset";
  function downloadCSV(records) {
    const quote = (value) => {
      let text = String(value ?? "");
      if (typeof value === "string" && /^\s*[=+@-]/.test(text))
        text = "'" + text;
      return '"' + text.replaceAll('"', '""') + '"';
    };
    const columns = stats.map((s) => s.name);
    const lines = [columns.map(quote).join(",")];
    for (const row of records)
      lines.push(columns.map((k) => quote(row[k])).join(","));
    offer(
      new Blob(["\ufeff", lines.join("\r\n")], {
        type: "text/csv;charset=utf-8",
      }),
      "Alma.csv",
    );
  }
  const report = (
    <article>
      <h2>Business performance report</h2>
      <p>
        {name} · {scopeLabel} · {current.length} rows
      </p>
      <Measures rows={current} items={measures} />
      {nums.map((n) => (
        <p key={n}>
          {n} · Total {fmt(sum(current, n), n)}
        </p>
      ))}
      {insights.map((i) => (
        <p key={i}>{i}</p>
      ))}
      <button disabled={creating} onClick={downloadPDF}>
        <Download />
        Download report PDF
      </button>
    </article>
  );
  let offset = 0;
  return (
    <DarkMode.Provider value={dark}>
      {file && (
        <div className="downloadNotice" role="status">
          <div>
            {file.filename} is ready. Check Downloads.
            <br />
            <a href={file.url} download={file.filename}>
              Download again
            </a>{" "}
            ·{" "}
            <a href={file.url} target="_blank" rel="noopener">
              Open file
            </a>
          </div>
          <button aria-label="Dismiss download" onClick={() => setFile(null)}>
            <X />
          </button>
        </div>
      )}
      <div className={collapsed ? "shell closed" : "shell"}>
        <nav>
          <div className="brand">Alma</div>
          <button className="workspace" onClick={() => open("Workspace")}>
            <Building2 />
            My workspace
            <ChevronsUpDown />
          </button>
          {pages.map((v, i) => {
            const Icon = icons[i];
            return (
              <React.Fragment key={v}>
                {[0, 3].includes(i) && (
                  <small>{i ? "ANALYSIS" : "WORKSPACE"}</small>
                )}
                <button
                  className={page === i ? "active" : ""}
                  onClick={() => {
                    P(i);
                    if (innerWidth < 800) W(true);
                  }}
                >
                  <Icon />
                  {v}
                </button>
              </React.Fragment>
            );
          })}
          <div className="bottom">
            <button onClick={() => open("Workspace")}>
              <Settings2 />
              Settings
            </button>
            <button className="profile" onClick={() => open("Workspace")}>
              <b>SR</b>
              <div>
                Sumit Ratnanii<sub>Personal workspace</sub>
              </div>
              <ChevronsUpDown />
            </button>
          </div>
        </nav>
        <main>
          <header>
            <button
              className="bare"
              aria-label="Toggle navigation"
              onClick={() => W(!collapsed)}
            >
              <PanelLeft />
            </button>
            <span>Workspace</span>
            <ChevronRight />
            {pages[page]}
            <div className="spacer" />
            <button
              className="themeToggle"
              onClick={toggleTheme}
              aria-label={switchLabel}
              title={switchLabel}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
            <button className="ask" onClick={() => open("Ask Alma")}>
              <Sparkles />
              Ask Alma
            </button>
            <button className="primary" onClick={() => open("Import data")}>
              <Plus />
              Import data
            </button>
          </header>
          <section>
            <div className="printInfo">
              Alma · {name} · {scope.length.toLocaleString()} rows ·{" "}
              {scopeLabel}
            </div>
            <div className="row heading">
              <div>
                <h1>
                  {page
                    ? pages[page]
                    : name === "Retail sales"
                      ? "Sales overview"
                      : name}
                </h1>
                <button
                  className="source bare"
                  onClick={() => open("Import data")}
                >
                  <Database />
                  {name}
                  {name === "Retail sales" ? " · Sample data" : ""}
                  <ChevronDown />
                </button>
              </div>
              <div className="spacer" />
              {[0, 4].includes(page) && (
                <button onClick={() => open("Date range")}>
                  <CalendarDays />
                  {range}
                  <ChevronDown />
                </button>
              )}
              {page === 0 && (
                <>
                  <button
                    onClick={() => {
                      setDraft({ type: "Columns", x: c, y: m });
                      open("Add visual");
                    }}
                  >
                    <Plus />
                    Add visual
                  </button>
                  <button onClick={() => open("Customize dashboard")}>
                    <SlidersHorizontal />
                    Customize
                  </button>
                </>
              )}
              <button onClick={() => open("Export")}>
                <Download />
                Export
              </button>
            </div>
            {[0, 4].includes(page) && (
              <>
                <div className="ribbon row">
                  <button onClick={() => open("Filters")}>
                    <Filter />
                    Filters
                  </button>
                  {page === 0 && (
                    <>
                      <button onClick={() => open("New measure")}>
                        <Calculator />
                        Measure
                      </button>
                      <button onClick={() => open("Pivot matrix")}>
                        <Table2 />
                        Matrix
                      </button>
                      <button onClick={() => open("Combine data")}>
                        <Combine />
                        Combine
                      </button>
                      <button onClick={() => open("Bookmarks")}>
                        <Bookmark />
                        Bookmarks
                      </button>
                    </>
                  )}
                  <div className="spacer" />
                  <button
                    title="Inspect filtered records"
                    onClick={() => open("Row details")}
                  >
                    <Search />
                    {current.length.toLocaleString()} rows
                  </button>
                  <button onClick={() => open("Saved reports")}>
                    <Save />
                    Save / Open
                  </button>
                </div>
                {tests.length > 0 && (
                  <div className="row chips">
                    {Object.entries(filters).map(([k, v]) => (
                      <button
                        key={k}
                        onClick={() => {
                          setFilters(
                            Object.fromEntries(
                              Object.entries(filters).filter(([n]) => n !== k),
                            ),
                          );
                          A("");
                        }}
                      >
                        {k} ·{" "}
                        {v.length > 2 ? v.length + " selected" : v.join(", ")}
                        <X />
                      </button>
                    ))}
                    <button
                      onClick={() => {
                        setFilters({});
                        A("");
                      }}
                    >
                      Clear all
                    </button>
                  </div>
                )}
              </>
            )}
            {[0, 4].includes(page) && !current.length ? (
              <article>
                No matching records. Clear filters or change the date range.
              </article>
            ) : page === 0 ? (
              <>
                <Measures
                  rows={current}
                  items={measures}
                  remove={(i) =>
                    setMeasures(measures.filter((_, j) => j !== i))
                  }
                />
                <div className="cards">
                  {metrics
                    .filter((n) => !hidden.includes(n))
                    .slice(0, 4)
                    .map((n, i) => {
                      const Icon = [DollarSign, ShoppingBag, TrendingUp, Users][
                          i
                        ],
                        v = nums.length ? sum(current, n) : current.length,
                        p = nums.length ? sum(prev, n) : prev.length,
                        d = ((v - p) / Math.abs(p)) * 100,
                        Arrow = d >= 0 ? ArrowUpRight : ArrowDownRight;
                      return (
                        <article
                          key={n}
                          onClick={() => K(nums.length ? n : "")}
                          style={{ "--accent": colors[i] }}
                        >
                          <div className="row">
                            <b className="badge">
                              <Icon />
                            </b>
                            {[
                              "Revenue",
                              "Orders",
                              "Profit",
                              "Customers",
                            ].includes(n)
                              ? "Total " + n.toLowerCase()
                              : n}
                          </div>
                          <strong>{fmt(v, n)}</strong>
                          <Line
                            mini
                            data={series(current, nums.length ? n : null)}
                            color={colors[i]}
                          />
                          {p ? (
                            <div className="change">
                              <em className={d < 0 ? "down" : ""}>
                                <Arrow />
                                {Math.abs(d).toFixed(1)}%
                              </em>{" "}
                              vs previous period
                            </div>
                          ) : (
                            <sub>{current.length} records</sub>
                          )}
                        </article>
                      );
                    })}
                </div>
                <div className="charts" style={{ "--split": sizes.split ?? 8 }}>
                  <Panel
                    id="trend"
                    label="trend"
                    sizes={sizes}
                    commit={setSizes}
                  >
                    <div className="row">
                      <h2>{m || "Record"} trend</h2>
                      <div className="spacer" />
                      <Select
                        list={metrics}
                        value={m || "Rows"}
                        onChange={(v) => K(nums.length ? v : "")}
                      />
                    </div>
                    <div className="legend">
                      <i />
                      Current period{" "}
                      {prev.length > 0 && (
                        <>
                          <i />
                          Previous period
                        </>
                      )}
                    </div>
                    {data.length > 1 ? (
                      <Line
                        data={data}
                        old={old.slice(0, data.length)}
                        color={colors[0]}
                        metric={m}
                        dated={date}
                      />
                    ) : (
                      <p>Choose a range with multiple observations.</p>
                    )}
                  </Panel>
                  <Panel
                    id="breakdown"
                    label="breakdown"
                    sizes={sizes}
                    commit={setSizes}
                  >
                    <div className="row">
                      <h2>
                        {m || "Records"} by {c.toLowerCase()}
                      </h2>
                      <div className="spacer" />
                      <button
                        className="bare"
                        aria-label="Chart settings"
                        onClick={() => open("Customize dashboard")}
                      >
                        <Ellipsis />
                      </button>
                    </div>
                    {bars || parts.some((a) => a[1] < 0) || !total ? (
                      <div>
                        {pie.map(([k, v], i) => (
                          <p key={i}>
                            {k} · {fmt(v, m)}
                            <b
                              style={{
                                display: "block",
                                height: 7,
                                background: colors[i],
                                width:
                                  (Math.abs(v) /
                                    Math.max(
                                      ...pie.map((a) => Math.abs(a[1])),
                                      1,
                                    )) *
                                    100 +
                                  "%",
                              }}
                            />
                          </p>
                        ))}
                      </div>
                    ) : (
                      <>
                        <div className="ring">
                          <svg viewBox="0 0 120 120">
                            {pie.map(([k, v], i) => {
                              const start = offset;
                              offset += (100 * v) / total;
                              return (
                                <circle
                                  key={i}
                                  cx="60"
                                  cy="60"
                                  r="49"
                                  fill="none"
                                  stroke={colors[i]}
                                  strokeWidth="17"
                                  pathLength="100"
                                  strokeDasharray={
                                    Math.max(0, (100 * v) / total - 0.55) +
                                    " 100"
                                  }
                                  strokeDashoffset={-start}
                                  transform="rotate(-90 60 60)"
                                >
                                  <title>
                                    {k} · {fmt(v, m)}
                                  </title>
                                </circle>
                              );
                            })}
                          </svg>
                          <div>
                            <sub>Total {m?.toLowerCase() || "records"}</sub>
                            <b>{fmt(total, m, true)}</b>
                          </div>
                        </div>
                        {pie.map(([k, v], i) => (
                          <div
                            className="part row"
                            key={i}
                            title="Filter dashboard"
                            onClick={() =>
                              filter({
                                [c]:
                                  i === 5
                                    ? parts.slice(5).map((a) => a[0])
                                    : [k],
                              })
                            }
                          >
                            <i style={{ background: colors[i] }} />
                            {k}
                            <div className="spacer" />
                            <b>{((100 * v) / total).toFixed(1)}%</b>
                          </div>
                        ))}
                      </>
                    )}
                  </Panel>
                </div>
                {visuals.length > 0 && (
                  <div className="extra">
                    {visuals.map((v, index) => (
                      <Panel
                        key={v.id}
                        id={v.id}
                        label={visualTitle(v)}
                        sizes={sizes}
                        commit={setSizes}
                        span={
                          index % 2 === 0 && index === visuals.length - 1
                            ? 12
                            : 6
                        }
                      >
                        <div className="row">
                          <h2>{visualTitle(v)}</h2>
                          <div className="spacer" />
                          <button
                            aria-label="Move earlier"
                            disabled={!index}
                            onClick={() => {
                              const a = visuals.slice();
                              a.splice(index, 1);
                              a.splice(index - 1, 0, v);
                              setVisuals(a);
                            }}
                          >
                            <ArrowUp />
                          </button>
                          <button
                            aria-label="Move later"
                            disabled={index === visuals.length - 1}
                            onClick={() => {
                              const a = visuals.slice();
                              a.splice(index, 1);
                              a.splice(index + 1, 0, v);
                              setVisuals(a);
                            }}
                          >
                            <ArrowDown />
                          </button>
                          <button
                            aria-label="Edit visual"
                            onClick={() => {
                              setDraft(v);
                              open("Edit visual");
                            }}
                          >
                            <Pencil />
                          </button>
                          <button
                            aria-label="Remove visual"
                            onClick={() =>
                              setVisuals(visuals.filter((a) => a !== v))
                            }
                          >
                            <X />
                          </button>
                        </div>
                        <Visual spec={v} rows={current} apply={filter} />
                      </Panel>
                    ))}
                  </div>
                )}
                <article className="insights">
                  <div className="row">
                    <Sparkles />
                    <h2>AI insights</h2>
                    <div className="spacer" />
                    <button className="bare" onClick={() => L(!all)}>
                      {all ? "Show less" : "View all"}
                      <ArrowRight />
                    </button>
                  </div>
                  <div className="findings">
                    {insights.slice(0, all ? 4 : 2).map((t, i) => (
                      <div key={i}>
                        <Lightbulb />
                        {t}
                      </div>
                    ))}
                  </div>
                </article>
              </>
            ) : page === 4 ? (
              report
            ) : (
              <article>
                <h2>
                  {rows.length} rows · {stats.length} columns
                </h2>
                <p>
                  {miss} missing values · {duplicates} duplicates · {out}{" "}
                  outliers
                </p>
                {page === 1 && (
                  <div className="row">
                    <button onClick={() => open("Calculated column")}>
                      <Calculator />
                      Calculated column
                    </button>
                    <button onClick={() => open("Combine data")}>
                      <Combine />
                      Combine data
                    </button>
                    <button onClick={() => open("Saved reports")}>
                      <Save />
                      Save / Open
                    </button>
                  </div>
                )}
                {page === 2 && (
                  <>
                    {lastFill?.after === db && (
                      <div className="row fillNotice" role="status">
                        {lastFill.count.toLocaleString()} missing cells filled.
                        <button
                          onClick={() => {
                            D(lastFill.before);
                            setLastFill(null);
                            A("");
                          }}
                        >
                          Undo fills
                        </button>
                      </div>
                    )}
                    <div className="row qualityActions">
                      {miss > 0 && (
                        <button
                          className="primary"
                          onClick={() => open("Fill missing values")}
                        >
                          <Lightbulb />
                          Fill missing values
                        </button>
                      )}
                      <button onClick={() => open("Review cleaning")}>
                        Review cleaning
                      </button>
                    </div>
                  </>
                )}
                {page === 3 && (
                  <p>
                    Suggested visuals ·{" "}
                    {date ? "Time series by " + date : "Row trend"} and
                    breakdown by {c}. Suggested totals · {metrics.join(", ")}.{" "}
                    <button
                      onClick={() => {
                        P(0);
                        open("Customize dashboard");
                      }}
                    >
                      Build dashboard
                    </button>
                  </p>
                )}
                <div className="table">
                  <table>
                    <thead>
                      <tr>
                        {(page === 1
                          ? stats.map((s) => s.name)
                          : [
                              "Column",
                              "Type",
                              "Distinct",
                              "Missing",
                              "Outliers",
                              "Min",
                              "Mean",
                              "Max",
                            ]
                        ).map((k) => (
                          <th key={k}>{k}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {(page === 1 ? rows.slice(0, 200) : stats).map((s, i) => (
                        <tr key={i}>
                          {(page === 1
                            ? stats.map((a) => s[a.name])
                            : [
                                s.name,
                                s.type,
                                s.unique,
                                s.missing,
                                s.outliers,
                                s.minimum,
                                s.mean,
                                s.maximum,
                              ]
                          ).map((v, j) => (
                            <td key={j}>
                              {typeof v === "number"
                                ? fmt(v)
                                : String(v ?? "—")}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {page === 1 && (
                  <p>Previewing the first {Math.min(200, rows.length)} rows.</p>
                )}
              </article>
            )}
          </section>
        </main>
        {modal && (
          <div
            className="overlay"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) M("");
            }}
          >
            <article
              role="dialog"
              className={
                ["Pivot matrix", "Row details"].includes(modal) ? "pivot" : ""
              }
            >
              <div className="row">
                <h2>{modal}</h2>
                <div className="spacer" />
                <button className="bare" onClick={() => M("")}>
                  <X />
                </button>
              </div>
              {modal === "Row details" ? (
                <Details rows={current} fields={stats.map((s) => s.name)} />
              ) : modal === "Calculated column" ? (
                <Column
                  db={db}
                  nums={nums}
                  date={date}
                  done={(d) => {
                    D(d);
                    M("");
                    A("");
                  }}
                />
              ) : modal === "Filters" ? (
                <Slicer
                  rows={rows}
                  dims={dims}
                  apply={(k, v) => filter({ [k]: v })}
                />
              ) : modal === "New measure" ? (
                <Measure
                  nums={nums}
                  dims={dims}
                  save={(v) => {
                    setMeasures([...measures, v]);
                    M("");
                  }}
                />
              ) : modal === "Pivot matrix" ? (
                <Pivot
                  rows={current}
                  dims={dims}
                  nums={nums}
                  measures={measures}
                  drill={filter}
                />
              ) : modal === "Combine data" ? (
                <CombineData
                  db={db}
                  done={(d) => {
                    D(d);
                    M("");
                    A("");
                    setFilters({});
                    setMarks([]);
                    B(0);
                  }}
                />
              ) : modal === "Saved reports" ? (
                <Library
                  snapshot={{ db, view, marks, measures }}
                  restore={(d) => {
                    D(d.db);
                    setMarks(d.marks);
                    setMeasures(d.measures);
                    restore(d.view);
                  }}
                />
              ) : modal === "Bookmarks" ? (
                <>
                  <p>
                    Capture this dashboard layout, date range and filters. Save
                    the report to keep bookmarks after refresh.
                  </p>
                  <form
                    className="row"
                    onSubmit={(e) => {
                      e.preventDefault();
                      setMarks([
                        ...marks,
                        { title: e.target.elements.title.value, view },
                      ]);
                      e.target.reset();
                    }}
                  >
                    <input required name="title" placeholder="Bookmark name" />
                    <button className="primary">Capture view</button>
                  </form>
                  {marks.map((v, i) => (
                    <div key={i} className="row">
                      <button onClick={() => restore(v.view)}>{v.title}</button>
                      <button
                        aria-label="Remove bookmark"
                        onClick={() =>
                          setMarks(marks.filter((_, j) => j !== i))
                        }
                      >
                        <X />
                      </button>
                    </div>
                  ))}
                </>
              ) : modal === "Add visual" || modal === "Edit visual" ? (
                <Builder
                  initial={draft}
                  rows={current}
                  nums={nums}
                  dims={dims}
                  cats={cats}
                  date={date}
                  save={(v) => {
                    setVisuals(
                      v.id
                        ? visuals.map((a) => (a.id === v.id ? v : a))
                        : [...visuals, { ...v, id: Date.now() }],
                    );
                    M("");
                    setTimeout(
                      () =>
                        document
                          .querySelector(".extra article:last-child")
                          ?.scrollIntoView({
                            block: "center",
                            behavior: "smooth",
                          }),
                      80,
                    );
                  }}
                />
              ) : modal === "Import data" ? (
                <>
                  <label className="upload">
                    <UploadCloud />
                    Choose CSV or Excel file
                    <input
                      type="file"
                      accept=".csv,.xlsx,.xls"
                      onChange={(e) => {
                        const f = e.target.files[0];
                        if (f) {
                          const fd = new FormData();
                          fd.append("file", f);
                          load("import", f.name, fd);
                        }
                      }}
                    />
                  </label>
                  <p>
                    Up to 12 MB and 50,000 rows. Import replaces the current
                    session.
                  </p>
                  <button onClick={() => load("sql", "PostgreSQL")}>
                    Import configured PostgreSQL view
                  </button>
                  <button onClick={() => load("sample", "Retail sales")}>
                    Load sample data
                  </button>
                  {busy && "Processing…"}
                </>
              ) : modal === "Date range" ? (
                <>
                  {[7, 14, 30, 0].map((n) => (
                    <button
                      disabled={!last && !!n}
                      key={n}
                      onClick={() => {
                        B(n);
                        M("");
                      }}
                    >
                      {days === n && <Check />}
                      {n ? "Last " + n + " days" : "All records"}
                    </button>
                  ))}
                  <p>Periods end on the latest date in your data.</p>
                </>
              ) : modal === "Customize dashboard" ? (
                <>
                  <p>Suggested KPIs · Show up to four totals</p>
                  {metrics.map((n) => (
                    <label key={n}>
                      <input
                        type="checkbox"
                        disabled={
                          hidden.includes(n) &&
                          metrics.filter((v) => !hidden.includes(v)).length >= 4
                        }
                        checked={!hidden.includes(n)}
                        onChange={() =>
                          F(
                            hidden.includes(n)
                              ? hidden.filter((a) => a !== n)
                              : [...hidden, n],
                          )
                        }
                      />
                      {n}
                    </label>
                  ))}
                  <label>
                    Measure
                    <Select
                      list={metrics}
                      value={m || "Rows"}
                      onChange={(n) => K(nums.length ? n : "")}
                    />
                  </label>
                  <label>
                    Group by
                    <Select list={dims} value={c} onChange={C} />
                  </label>
                  <label>
                    Chart
                    <Select
                      list={["Donut", "Bars"]}
                      value={bars ? "Bars" : "Donut"}
                      onChange={(v) => T(v === "Bars")}
                    />
                  </label>
                  <button className="primary" onClick={() => M("")}>
                    Done
                  </button>
                </>
              ) : modal === "Fill missing values" ? (
                <Impute
                  db={db}
                  apply={async (updated, count, cancelled) => {
                    const profile = await api("profile", updated);
                    if (cancelled.current) return;
                    const after = { ...db, ...profile, rows: updated };
                    setLastFill({ before: db, after, count });
                    D(after);
                    A("");
                    M("");
                  }}
                />
              ) : modal === "Review cleaning" ? (
                <form onSubmit={clean}>
                  {miss > 0 && (
                    <button
                      type="button"
                      onClick={() => open("Fill missing values")}
                    >
                      Fill missing values instead of dropping rows
                    </button>
                  )}
                  <p>
                    Changes replace the working copy. Export first to keep a
                    backup.
                  </p>
                  <label>
                    <input type="checkbox" name="dup" />
                    Remove duplicate rows
                  </label>
                  <label>
                    <input type="checkbox" name="missing" />
                    Drop rows with missing values
                  </label>
                  <label>
                    <input type="checkbox" name="out" />
                    Cap outliers at 1.5 × IQR fences
                  </label>
                  <button className="primary">Approve and clean</button>
                </form>
              ) : modal === "Ask Alma" ? (
                <>
                  <p>
                    Ask for totals, averages, counts or extremes by column.
                    Grouped answers show up to 20 results.
                  </p>
                  {[
                    m
                      ? "Total " + m + (cats.length ? " by " + cats[0] : "")
                      : "Count rows",
                    m ? "Average " + m : "Count rows by " + c,
                  ].map((t) => (
                    <button key={t} onClick={() => ask(t)}>
                      {t}
                    </button>
                  ))}
                  <form
                    className="row"
                    onSubmit={(e) => {
                      e.preventDefault();
                      ask(q);
                    }}
                  >
                    <input
                      autoFocus
                      value={q}
                      placeholder="Ask about your data…"
                      onChange={(e) => Q(e.target.value)}
                    />
                    <button className="primary">Ask</button>
                  </form>
                  <p style={{ whiteSpace: "pre-line" }}>{answer}</p>
                </>
              ) : modal === "Export" ? (
                <>
                  {[0, 4].includes(page) && (
                    <button
                      className="primary"
                      disabled={creating || !scope.length}
                      onClick={downloadPDF}
                    >
                      <Download />
                      {creating
                        ? "Creating PDF…"
                        : page === 0
                          ? "Download dashboard PDF"
                          : "Download report PDF"}
                    </button>
                  )}
                  <button onClick={() => open("Saved reports")}>
                    <Save />
                    Save editable report in this browser
                  </button>
                  <button
                    onClick={() => {
                      M("");
                      setTimeout(() => window.print(), 100);
                    }}
                  >
                    Print current view / Save PDF
                  </button>
                  <button
                    onClick={() => {
                      P(4);
                      M("");
                    }}
                  >
                    Open business report
                  </button>
                  <p>
                    {name} · {scope.length.toLocaleString()} of{" "}
                    {rows.length.toLocaleString()} rows
                    <br />
                    {scopeLabel}
                  </p>
                  <button
                    disabled={!scope.length}
                    onClick={() => downloadCSV(scope)}
                  >
                    Download selected rows as CSV
                  </button>
                  {scope.length !== rows.length && (
                    <button onClick={() => downloadCSV(rows)}>
                      Download all {rows.length.toLocaleString()} rows as CSV
                    </button>
                  )}
                </>
              ) : (
                <>
                  <p>Personal workspace · Sumit Ratnanii</p>
                  <button onClick={toggleTheme}>
                    {dark ? <Sun /> : <Moon />}
                    {switchLabel}
                  </button>
                  <p>
                    {name} · {rows.length} rows. Data and dashboard changes last
                    until refresh unless saved using Save / Open.
                  </p>
                  <button onClick={() => open("Customize dashboard")}>
                    Dashboard settings
                  </button>
                  <button onClick={() => open("Import data")}>
                    Switch dataset
                  </button>
                </>
              )}
              {error && <p className="down">{error}</p>}
            </article>
          </div>
        )}
      </div>
    </DarkMode.Provider>
  );
}
createRoot(document.querySelector("#root")).render(<App />);
