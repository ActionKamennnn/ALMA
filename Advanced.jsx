import React, { useEffect, useRef, useState } from "react";
import * as ec from "echarts";
import world from "world-atlas/countries-110m.json";
import { feature } from "topojson-client";
import { geoCentroid } from "d3-geo";
const geo = feature(world, world.objects.countries);
ec.registerMap("Earth", geo);
const palette = [
  "#009b85",
  "#6085ef",
  "#a27ae9",
  "#f5ab56",
  "#ed7784",
  "#599da6",
  "#17769d",
  "#a3bf52",
];
const field = (r, k) => String(r[k] ?? "(Blank)");
const fmt = (n) => n.toLocaleString("en-US", { maximumFractionDigits: 2 });
const short = (n) =>
  n.toLocaleString("en-US", { notation: "compact", maximumFractionDigits: 1 });
function build(rows, { type: t, x, y, z, target, line }, note) {
  const total = (a, key = y) =>
    key ? a.reduce((v, r) => v + (Number(r[key]) || 0), 0) : a.length;
  const split = (a, key) =>
    Array.from(
      Map.groupBy(a, (r) => field(r, key)),
      ([name, items]) => ({ name, items, value: total(items) }),
    );
  const all = split(rows, x);
  const sorted = all.sort((a, b) => b.value - a.value);
  const pick = (a, n) => {
    if (a.length > n) note.add("Showing " + n + " of " + a.length + " groups");
    return a.slice(0, n);
  };
  const chronological = [
    "Stacked area",
    "100% area",
    "Multi-line",
    "Dual line",
    "Ribbon",
  ].includes(t);
  const groups = chronological
      ? pick(
          [...all].sort((a, b) =>
            a.name.localeCompare(b.name, undefined, { numeric: true }),
          ),
          t === "Ribbon" ? 8 : 1000,
        )
      : pick(sorted, 12),
    labels = groups.map((g) => g.name),
    values = groups.map((g) => g.value),
    points = groups.map(({ name, value }) => ({ name, value }));
  const pos = () => {
    if (values.some((v) => v < 0) || !values.some((v) => v > 0))
      throw Error(
        "Choose a measure with nonnegative totals and at least one positive value.",
      );
  };
  const grid = { left: 12, right: 20, bottom: 20, top: 38, containLabel: true };
  const category = {
      type: "category",
      data: labels,
      axisLabel: { width: 76, overflow: "truncate", rotate: 25 },
    },
    numeric = { type: "value", axisLabel: { formatter: short } };
  const legend = { type: "scroll", top: 0 };
  const base = { grid, xAxis: category, yAxis: numeric };
  if (["Donut", "Rose", "Funnel", "Treemap", "Radar"].includes(t)) {
    pos();
    if (t === "Treemap")
      return {
        series: [
          {
            type: "treemap",
            roam: false,
            nodeClick: false,
            breadcrumb: { show: false },
            width: "99%",
            height: "95%",
            data: points,
          },
        ],
      };
    if (t === "Funnel")
      return {
        series: [
          {
            type: "funnel",
            left: "10%",
            width: "80%",
            top: 8,
            bottom: 8,
            label: { position: "inside" },
            gap: 3,
            data: points,
          },
        ],
      };
    if (t === "Radar") {
      if (groups.length < 3)
        throw Error("Select a field with at least three groups.");
      return {
        radar: {
          radius: "62%",
          indicator: labels.map((name) => ({ name, max: values[0] * 1.1 })),
        },
        series: [
          {
            type: "radar",
            areaStyle: { opacity: 0.22 },
            data: [{ value: values, name: y || "Records" }],
          },
        ],
      };
    }
    return {
      legend,
      series: [
        {
          type: "pie",
          roseType: t === "Rose" ? "area" : false,
          radius: [t === "Rose" ? "12%" : "48%", "76%"],
          center: ["50%", "55%"],
          label: { show: false },
          data: points,
        },
      ],
    };
  }
  if (t === "Gauge") {
    note.clear();
    const v = total(rows),
      goal = Number(target);
    if (!(goal > 0)) throw Error("Enter a positive target.");
    return {
      series: [
        {
          type: "gauge",
          min: Math.min(0, v),
          max: Math.max(goal, v),
          startAngle: 205,
          endAngle: -25,
          progress: { show: true, width: 16 },
          axisLine: { lineStyle: { width: 16 } },
          axisLabel: { formatter: short },
          detail: { formatter: short, fontSize: 26, offsetCenter: [0, "34%"] },
          title: { offsetCenter: [0, "60%"] },
          data: [
            { name: fmt((v / goal) * 100) + "% of " + short(goal), value: v },
          ],
        },
      ],
    };
  }
  if (["Filled map", "Bubble map"].includes(t)) {
    note.clear();
    const names = new Map(
      geo.features.map((f) => [f.properties.name.toLowerCase(), f]),
    );
    for (const [key, v] of Object.entries({
      usa: "united states of america",
      us: "united states of america",
      "united states": "united states of america",
      uk: "united kingdom",
      uae: "united arab emirates",
    }))
      names.set(key, names.get(v));
    const matches = new Map();
    for (const g of all) {
      const f = names.get(g.name.trim().toLowerCase());
      if (f) matches.set(f, (matches.get(f) || 0) + g.value);
    }
    if (!matches.size)
      throw Error(
        "Select a country field with English country names, such as Canada or India. Sales regions like East have no country coordinates.",
      );
    const data = Array.from(matches, ([f, value]) => ({
      name: f.properties.name,
      value,
      center: geoCentroid(f),
    }));
    const max = Math.max(...data.map((d) => Math.abs(d.value)), 1);
    note.add(matches.size + " countries mapped · Natural Earth");
    const map = {
      map: "Earth",
      roam: true,
      left: 8,
      right: 8,
      top: 10,
      bottom: 30,
      itemStyle: { areaColor: "#edf1f5", borderColor: "#c6ced6" },
    };
    return t === "Filled map"
      ? {
          visualMap: {
            min: Math.min(0, ...data.map((d) => d.value)),
            max,
            orient: "horizontal",
            bottom: 0,
            left: "center",
            inRange: { color: ["#e0f5f1", "#008572"] },
          },
          series: [{ type: "map", ...map, data }],
        }
      : {
          geo: map,
          series: [
            {
              type: "scatter",
              coordinateSystem: "geo",
              symbolSize: (v) => 5 + 32 * Math.sqrt(Math.abs(v[2]) / max),
              data: data.map((d) => ({
                name: d.name,
                value: [...d.center, d.value],
              })),
            },
          ],
        };
  }
  if (t === "Box plot") {
    const data = groups.map((g) => {
      const a = g.items
        .map((r) => r[y])
        .filter((v) => v != null)
        .sort((a, b) => a - b);
      return a.length
        ? [0, 0.25, 0.5, 0.75, 1].map((q) => a[Math.round(q * (a.length - 1))])
        : "-";
    });
    note.add("Whiskers show minimum and maximum");
    return { ...base, series: [{ type: "boxplot", data }] };
  }
  if (["Combo", "Dual line"].includes(t))
    return {
      ...base,
      legend,
      grid: { ...grid, right: 16 },
      yAxis: [numeric, numeric],
      series: [
        { type: t === "Combo" ? "bar" : "line", name: y, data: values },
        {
          type: "line",
          name: z,
          yAxisIndex: 1,
          data: groups.map((g) => total(g.items, z)),
        },
      ],
    };
  if (t === "Waterfall") {
    const ordered = all
      .slice()
      .sort((a, b) =>
        a.name.localeCompare(b.name, undefined, { numeric: true }),
      )
      .slice(0, 20);
    note.clear();
    if (all.length > 20) note.add("First 20 groups in label order");
    let acc = 0;
    const data = ordered.map((g, i) => [i, acc, (acc += g.value), g.value]);
    data.push([data.length, 0, acc, acc]);
    return {
      ...base,
      xAxis: { ...category, data: [...ordered.map((g) => g.name), "Total"] },
      series: [
        {
          type: "custom",
          encode: { x: 0, y: [1, 2], tooltip: 3 },
          data,
          renderItem: (params, api) => {
            const a = api.coord([api.value(0), api.value(1)]),
              b = api.coord([api.value(0), api.value(2)]),
              w = api.size([1, 0])[0] * 0.66;
            return {
              type: "rect",
              shape: {
                x: a[0] - w / 2,
                y: Math.min(a[1], b[1]),
                width: w,
                height: Math.max(1, Math.abs(a[1] - b[1])),
              },
              style: {
                fill:
                  params.dataIndex === ordered.length
                    ? palette[1]
                    : api.value(3) < 0
                      ? palette[4]
                      : palette[0],
              },
            };
          },
        },
      ],
    };
  }
  if (["Spline", "Step", "Cumulative", "Lollipop"].includes(t)) {
    note.clear();
    const a =
      t === "Lollipop"
        ? pick(sorted, 15)
        : pick(
            [...all].sort((a, b) =>
              a.name.localeCompare(b.name, undefined, { numeric: true }),
            ),
            1000,
          );
    let sum = 0;
    const data = a.map((g) =>
      t === "Cumulative" ? (sum += g.value) : g.value,
    );
    return {
      ...base,
      xAxis: { ...category, data: a.map((g) => g.name) },
      series:
        t === "Lollipop"
          ? [
              { type: "bar", barWidth: 2, data },
              { type: "scatter", symbolSize: 10, data },
            ]
          : [
              {
                type: "line",
                smooth: t === "Spline",
                step: t === "Step" ? "end" : false,
                data,
              },
            ],
    };
  }
  if (["Sunburst", "Tree", "Sankey"].includes(t)) {
    const children = groups.map((g) => ({
      ...g,
      children: pick(
        split(g.items, z).sort((a, b) => b.value - a.value),
        8,
      ).map(({ name, value }) => ({ name, value })),
    }));
    if (t === "Sunburst") {
      pos();
      return {
        series: [
          {
            type: "sunburst",
            radius: ["10%", "95%"],
            data: children.map(({ name, children }) => ({ name, children })),
            label: { minAngle: 12 },
          },
        ],
      };
    }
    if (t === "Tree")
      return {
        series: [
          {
            type: "tree",
            roam: true,
            left: "12%",
            right: "24%",
            top: 8,
            bottom: 8,
            initialTreeDepth: 1,
            label: { position: "left" },
            leaves: { label: { position: "right" } },
            data: [
              {
                name: y || "Count",
                children: children.map(({ name, children, value }) => ({
                  name,
                  value,
                  children,
                })),
              },
            ],
          },
        ],
      };
    if (t === "Sankey") {
      pos();
      const links = children.flatMap((g) =>
        g.children
          .filter((c) => c.value > 0)
          .map((c) => ({
            source: x + " · " + g.name,
            target: z + " → " + c.name,
            value: c.value,
          })),
      );
      return {
        series: [
          {
            type: "sankey",
            left: 8,
            right: 120,
            nodeGap: 4,
            lineStyle: { color: "gradient", opacity: 0.35 },
            data: [...new Set(links.flatMap((l) => [l.source, l.target]))].map(
              (name) => ({ name }),
            ),
            links,
          },
        ],
      };
    }
  }
  const cols = pick(
    split(rows, z).sort((a, b) => b.items.length - a.items.length),
    8,
  );
  const arrays = groups.map(
    (g) => new Map(split(g.items, z).map((c) => [c.name, c.value])),
  );
  const matrix = cols.map((col) => arrays.map((a) => a.get(col.name) || 0));
  if (t === "Stacked combo")
    return {
      ...base,
      legend,
      yAxis: [numeric, numeric],
      series: [
        ...cols.map((c, i) => ({
          name: c.name,
          type: "bar",
          stack: "total",
          data: matrix[i],
        })),
        {
          type: "line",
          name: line,
          yAxisIndex: 1,
          data: groups.map((g) => total(g.items, line)),
        },
      ],
    };
  if (t === "Ribbon") {
    if (labels.length < 2 || matrix.flat().some((v) => v < 0))
      throw Error("Select at least two groups with nonnegative values.");
    const nodes = [],
      links = [];
    labels.forEach((label, j) => {
      cols
        .map((c, i) => ({ i, v: matrix[i][j] }))
        .sort((a, b) => b.v - a.v)
        .forEach(({ i, v }) => {
          const name = label + " · " + cols[i].name;
          nodes.push({
            name,
            depth: j,
            value: v,
            itemStyle: { color: palette[i] },
          });
          if (j && v && matrix[i][j - 1])
            links.push({
              source: labels[j - 1] + " · " + cols[i].name,
              target: name,
              value: Math.min(v, matrix[i][j - 1]),
            });
        });
    });
    note.add("Ranked by value within each group");
    return {
      series: [
        {
          type: "sankey",
          data: nodes,
          links,
          layoutIterations: 0,
          nodeWidth: 16,
          nodeGap: 5,
          top: 15,
          bottom: 15,
          left: 15,
          right: 15,
          label: { show: false },
          lineStyle: { color: "source", opacity: 0.32 },
        },
      ],
    };
  }
  if (t === "Heatmap") {
    const flat = matrix.flat();
    return {
      ...base,
      grid: { ...grid, top: 12, bottom: 48 },
      yAxis: {
        ...category,
        data: cols.map((c) => c.name),
        axisLabel: { width: 85, overflow: "truncate" },
      },
      visualMap: {
        min: Math.min(0, ...flat),
        max: Math.max(1, ...flat),
        orient: "horizontal",
        bottom: 0,
        left: "center",
        inRange: { color: ["#ebf7f6", "#008572"] },
      },
      series: [
        {
          type: "heatmap",
          data: matrix.flatMap((a, i) => a.map((v, j) => [j, i, v])),
        },
      ],
    };
  }
  const horizontal = t.endsWith("bars"),
    percent = t.startsWith("100%"),
    area = t.endsWith("area"),
    multi = t === "Multi-line";
  if (percent && matrix.flat().some((v) => v < 0))
    throw Error("Percentage stacks require nonnegative values.");
  const axis = percent
    ? { type: "value", max: 100, axisLabel: { formatter: "{value}%" } }
    : numeric;
  return {
    legend,
    grid,
    xAxis: horizontal ? axis : category,
    yAxis: horizontal ? category : axis,
    series: cols.map((c, i) => ({
      name: c.name,
      type: area || multi ? "line" : "bar",
      stack: multi || t.startsWith("Clustered") ? undefined : "total",
      areaStyle: area ? {} : undefined,
      data: matrix[i].map((v, j) =>
        percent
          ? +((100 * v) / (matrix.reduce((s, a) => s + a[j], 0) || 1)).toFixed(
              2,
            )
          : v,
      ),
    })),
  };
}
export default function Advanced({ rows, spec, dark }) {
  const ref = useRef(),
    [msg, M] = useState("");
  useEffect(() => {
    const el = ref.current;
    const note = new Set();
    let chart, obs;
    try {
      const options = build(rows, spec, note);
      chart = ec.init(el, dark ? "dark" : null, { renderer: "svg" });
      chart.setOption({
        backgroundColor: "transparent",
        animation: false,
        color: palette,
        textStyle: {
          fontFamily: "DM Sans Variable",
          color: dark ? "#c6d1dc" : "#526071",
        },
        tooltip: { trigger: "item", renderMode: "richText", confine: true },
        ...options,
      });
      M([...note].join(" · "));
      obs = new ResizeObserver(() => chart.resize());
      obs.observe(el);
    } catch (e) {
      M(e.message);
    }
    return () => {
      obs?.disconnect();
      chart?.dispose();
    };
  }, [rows, spec, dark]);
  return (
    <>
      <div className="advanced" ref={ref} style={{ height: 300 }} />
      <sub>{msg}</sub>
    </>
  );
}
