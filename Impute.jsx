import React, { useMemo, useState } from "react";
import { Check, Lightbulb } from "lucide-react";

function analyze(column, rows) {
  const { name, type, missing, outliers } = column;
  const observed = rows.map((r) => r[name]).filter((v) => v != null);
  const counts = new Map();
  for (const v of observed) counts.set(v, (counts.get(v) || 0) + 1);
  const frequency = Math.max(0, ...counts.values());
  const modes = [...counts.keys()].filter((v) => counts.get(v) === frequency);
  const values = {};
  const n = observed.length;
  if (type === "Number" && n) {
    observed.sort((a, b) => a - b);
    const middle = Math.floor(n / 2);
    values.Mean = Number((observed.reduce((a, b) => a + b, 0) / n).toFixed(10));
    values.Median =
      n % 2
        ? observed[middle]
        : Number(((observed[middle - 1] + observed[middle]) / 2).toFixed(10));
  }
  if (frequency > 1) values.Mode = modes[0];
  let method = "Skip",
    reason;
  if (!n)
    reason = "This column is empty. There are no values to estimate from.";
  else if (type === "Date")
    reason = "An invented date could change the time trend.";
  else if (
    /(?:^|[ _-])(id|sku|zip|postal|phone|code|email|key|postcode)(?:$|[ _-])/i.test(
      name,
    ) ||
    /[a-z](ID|Id)$/.test(name) ||
    /^(customer|order|employee|user|product|transaction)id$/i.test(name)
  )
    reason = "This looks like an identifier. Check the original source.";
  else if (n < 2) reason = "Only one value is available.";
  else if (type === "Number") {
    const spread = Math.sqrt(
      observed.reduce((a, v) => a + (v - values.Mean) ** 2, 0) / n,
    );
    const skewed = Math.abs(values.Mean - values.Median) > 0.2 * spread;
    method = outliers || skewed ? "Median" : "Mean";
    reason = outliers
      ? "Outliers can pull the mean away from typical values."
      : skewed
        ? "The mean and median differ substantially relative to the spread."
        : "The values have no flagged outliers and the mean is close to the median.";
  } else if (frequency < 2) reason = "Every observed value is unique.";
  else if (modes.length > 1)
    reason = "Several values tie for most frequent. Choose one manually.";
  else {
    method = "Mode";
    reason =
      "The most frequent value occurs " +
      frequency.toLocaleString() +
      " times in " +
      n.toLocaleString() +
      " observations.";
  }
  return {
    name,
    type,
    missing,
    values,
    method,
    reason,
    modes: frequency > 1 ? modes : [],
  };
}

export default function Impute({ db, apply }) {
  const cancelled = React.useRef(false);
  React.useEffect(() => {
    cancelled.current = false;
    return () => {
      cancelled.current = true;
    };
  }, []);
  const columns = useMemo(
    () => db.stats.filter((s) => s.missing).map((s) => analyze(s, db.rows)),
    [db],
  );
  const [choices, set] = useState({}),
    [busy, wait] = useState(false),
    [error, E] = useState("");
  const plan = columns.map((c, i) => {
    const method = choices[i]?.method ?? c.method;
    const index = choices[i]?.index;
    const tied = method === "Mode" && c.modes.length > 1;
    const value = tied ? c.modes[index] : c.values[method];
    return { ...c, selected: method, index, tied, value };
  });
  const active = plan.filter((c) => c.value != null);
  const count = active.reduce((n, c) => n + c.missing, 0);
  const incomplete = plan.some((c) => c.selected !== "Skip" && c.value == null);
  async function run() {
    wait(true);
    try {
      const rows = db.rows.map((row) => {
        const next = { ...row };
        for (const c of active) if (row[c.name] == null) next[c.name] = c.value;
        return next;
      });
      await apply(rows, count, cancelled);
    } catch (e) {
      E(e.message);
      wait(false);
    }
  }
  return (
    <div className="impute">
      <p>
        Review the suggested fills below. Alma uses all observed values in each
        column, regardless of dashboard filters. Only missing cells will change.
      </p>
      <div className="row">
        <button disabled={busy} onClick={() => set({})}>
          <Lightbulb />
          Use suggestions
        </button>
        <button
          disabled={busy}
          onClick={() =>
            set(
              Object.fromEntries(
                columns.map((_, i) => [i, { method: "Skip" }]),
              ),
            )
          }
        >
          Skip all
        </button>
      </div>
      {plan.map((c, i) => (
        <div className="fillRow" key={c.name}>
          <div>
            <b>{c.name}</b>
            <sub>
              {c.type} · {c.missing.toLocaleString()} missing (
              {((100 * c.missing) / db.rows.length).toFixed(1)}%)
            </sub>
            <p>
              <b>
                Suggested · {c.method}
                {c.method !== "Skip" ? " → " + c.values[c.method] : ""}
              </b>
              <br />
              {c.reason}
            </p>
            {c.missing >= db.rows.length / 2 && (
              <sub>
                At least half the values are missing. Review this estimate
                carefully.
              </sub>
            )}
          </div>
          <div>
            <label>
              Method
              <select
                aria-label={"Method for " + c.name}
                disabled={busy || !Object.keys(c.values).length}
                value={c.selected}
                onChange={(e) =>
                  set({ ...choices, [i]: { method: e.target.value } })
                }
              >
                {["Skip", ...Object.keys(c.values)].map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
            {c.tied && (
              <select
                aria-label={"Mode for " + c.name}
                disabled={busy}
                value={c.index ?? ""}
                onChange={(e) =>
                  set({
                    ...choices,
                    [i]: { method: "Mode", index: +e.target.value },
                  })
                }
              >
                <option disabled value="">
                  Choose a tied value
                </option>
                {c.modes.map((v, j) => (
                  <option key={j} value={j}>
                    {String(v)}
                  </option>
                ))}
              </select>
            )}
            <div className="fillPreview">
              {c.selected === "Skip"
                ? "Leave blank"
                : c.value == null
                  ? "Selection required"
                  : "Fill with " + String(c.value)}
            </div>
          </div>
        </div>
      ))}
      {error && <p role="alert">{error}</p>}
      <div className="row fillAction">
        <sub>
          {count.toLocaleString()} cells in {active.length} columns · No rows
          removed
        </sub>
        <div className="spacer" />
        <button
          className="primary"
          disabled={busy || !count || incomplete}
          onClick={run}
        >
          <Check />
          {busy ? "Updating…" : "Apply fills"}
        </button>
      </div>
    </div>
  );
}
