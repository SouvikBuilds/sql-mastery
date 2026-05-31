import React, { useState } from "react";

const KW = new Set(
  "SELECT FROM WHERE JOIN INNER LEFT RIGHT FULL OUTER CROSS ON AND OR NOT NULL IS IN EXISTS GROUP BY HAVING ORDER ASC DESC LIMIT DISTINCT AS WITH UNION ALL CASE WHEN THEN ELSE END OVER PARTITION ROWS RANGE BETWEEN UNBOUNDED PRECEDING FOLLOWING CURRENT ROW COLLATE NOCASE BINARY USING RECURSIVE REPEAT".split(
    " ",
  ),
);
const FN = new Set(
  "ROW_NUMBER RANK DENSE_RANK LAG LEAD SUM AVG COUNT MAX MIN FIRST_VALUE LAST_VALUE COALESCE CAST NTILE CUME_DIST ILIKE LOWER UPPER".split(
    " ",
  ),
);

function hilite(code) {
  return code.split("\n").map((line, li) => {
    if (line.trim().startsWith("--"))
      return (
        <div key={li} style={{ color: "#6A9955" }}>
          {line}
        </div>
      );
    const tokens = line
      .split(/(\s+|'[^']*'|"[^"]*"|\b\w+\b|[(),.;*=<>!+\-/%|])/g)
      .filter(Boolean);
    return (
      <div key={li}>
        {tokens.map((t, ti) => {
          const u = t.toUpperCase().trim();
          let c = "#D4D4D4";
          if (t.startsWith("'") || t.startsWith('"')) c = "#CE9178";
          else if (KW.has(u)) c = "#569CD6";
          else if (FN.has(u)) c = "#DCDCAA";
          else if (/^\d+(\.\d+)?$/.test(t)) c = "#B5CEA8";
          else if (/^[a-z_]\w*$/.test(t) && !KW.has(u)) c = "#9CDCFE";
          return (
            <span key={ti} style={{ color: c }}>
              {t}
            </span>
          );
        })}
      </div>
    );
  });
}

function Code({ sql, caption }) {
  return (
    <div style={{ margin: "10px 0" }}>
      <pre
        style={{
          background: "#0A0E1A",
          padding: "14px 16px",
          borderRadius: "8px",
          fontSize: "12.5px",
          lineHeight: "1.7",
          overflowX: "auto",
          border: "1px solid #2A2D3A",
          margin: 0,
          fontFamily: "'Cascadia Code','Fira Code',monospace",
        }}
      >
        {hilite(sql)}
      </pre>
      {caption && (
        <p
          style={{
            fontSize: "12px",
            color: "#6B7280",
            margin: "5px 0 0 4px",
            fontStyle: "italic",
          }}
        >
          {caption}
        </p>
      )}
    </div>
  );
}

function Box({ title, children, color = "#569CD6", style = {} }) {
  return (
    <div
      style={{
        background: color + "11",
        border: `1px solid ${color}33`,
        borderLeft: `3px solid ${color}`,
        borderRadius: "8px",
        padding: "12px 14px",
        margin: "10px 0",
        ...style,
      }}
    >
      {title && (
        <p
          style={{
            color,
            fontWeight: 700,
            fontSize: "12px",
            margin: "0 0 6px",
            textTransform: "uppercase",
            letterSpacing: "0.06em",
          }}
        >
          {title}
        </p>
      )}
      <div style={{ color: "#C9D1D9", fontSize: "13px", lineHeight: "1.75" }}>
        {children}
      </div>
    </div>
  );
}

function Tag({ children, color = "#569CD6" }) {
  return (
    <span
      style={{
        background: color + "22",
        color,
        border: `1px solid ${color}44`,
        padding: "2px 8px",
        borderRadius: "4px",
        fontSize: "11px",
        fontWeight: 600,
        fontFamily: "monospace",
      }}
    >
      {children}
    </span>
  );
}

// ─── EXECUTION ORDER ──────────────────────────────────────────────────────────
const STEPS = [
  {
    n: 1,
    kw: "FROM",
    color: "#4EC9B0",
    icon: "ti-table",
    desc: "Database locates and loads the source table(s). This is the ACTUAL first step — not SELECT!",
    tip: "WHERE am I getting data from?",
  },
  {
    n: 2,
    kw: "JOIN",
    color: "#4EC9B0",
    icon: "ti-arrows-join",
    desc: "Tables are combined using the ON condition. All JOIN logic (INNER/LEFT/RIGHT/FULL) is resolved here.",
    tip: "Combine tables into one mega virtual table",
  },
  {
    n: 3,
    kw: "WHERE",
    color: "#F87171",
    icon: "ti-filter",
    desc: "Individual rows are filtered. Cannot use SELECT aliases or aggregate functions (they don't exist yet!)",
    tip: "Filter rows one-by-one BEFORE grouping",
  },
  {
    n: 4,
    kw: "GROUP BY",
    color: "#FBBF24",
    icon: "ti-layout-rows",
    desc: "Remaining rows are collapsed into groups by the specified columns. Enables aggregate functions.",
    tip: "Crush multiple rows into one per group",
  },
  {
    n: 5,
    kw: "HAVING",
    color: "#F87171",
    icon: "ti-filter-cog",
    desc: "Groups are filtered. You CAN use aggregates (SUM, COUNT, etc.) here — that's HAVING's superpower.",
    tip: "WHERE clause, but for groups",
  },
  {
    n: 6,
    kw: "SELECT",
    color: "#569CD6",
    icon: "ti-columns",
    desc: "Column expressions are evaluated. Window functions run HERE. This is step 6 — writing it first is a lie!",
    tip: "Pick and compute what to actually show",
  },
  {
    n: 7,
    kw: "DISTINCT",
    color: "#C586C0",
    icon: "ti-copy-off",
    desc: "Duplicate rows are removed from the computed result set.",
    tip: "Remove duplicates from selected output",
  },
  {
    n: 8,
    kw: "ORDER BY",
    color: "#CE9178",
    icon: "ti-arrows-sort",
    desc: "Results are sorted. SELECT aliases ARE usable here (SELECT ran in step 6, so aliases exist now!).",
    tip: "Sort the final result",
  },
  {
    n: 9,
    kw: "LIMIT/OFFSET",
    color: "#B5CEA8",
    icon: "ti-scissors",
    desc: "Row count is restricted. Happens absolutely last. OFFSET skips N rows before applying LIMIT.",
    tip: "Slice only N rows from final result",
  },
];

function ExecutionOrder() {
  const [sel, setSel] = useState(null);
  const s = sel !== null ? STEPS[sel] : null;
  return (
    <div>
      <Box title="Core Mental Model" color="#F87171">
        The order you <strong style={{ color: "#F87171" }}>write</strong> SQL ≠
        the order it <strong style={{ color: "#4EC9B0" }}>executes</strong>.
        This gap explains almost every SQL "why doesn't this work?!" moment.
        Memorise this order and SQL confusion drops by 80%.
      </Box>
      <div
        style={{
          display: "flex",
          gap: "14px",
          flexWrap: "wrap",
          marginTop: "14px",
        }}
      >
        <div style={{ flex: "0 0 220px" }}>
          <p style={{ color: "#4B5563", fontSize: "11px", margin: "0 0 6px" }}>
            TAP ANY STEP
          </p>
          {STEPS.map((st, i) => (
            <div
              key={i}
              onClick={() => setSel(i === sel ? null : i)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "7px 10px",
                marginBottom: "3px",
                background: sel === i ? st.color + "1A" : "#111827",
                border: `1px solid ${sel === i ? st.color + "55" : "#1F2937"}`,
                borderRadius: "7px",
                cursor: "pointer",
                transition: "all 0.12s",
              }}
            >
              <span
                style={{
                  background: st.color + "28",
                  color: st.color,
                  borderRadius: "50%",
                  width: "22px",
                  height: "22px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "10px",
                  fontWeight: 700,
                  flexShrink: 0,
                }}
              >
                {st.n}
              </span>
              <code
                style={{
                  color: sel === i ? st.color : "#9CA3AF",
                  fontSize: "12px",
                  fontWeight: sel === i ? 700 : 400,
                }}
              >
                {st.kw}
              </code>
              <i
                className={`ti ${st.icon}`}
                style={{
                  color: st.color,
                  marginLeft: "auto",
                  fontSize: "13px",
                  opacity: 0.8,
                }}
                aria-hidden="true"
              />
            </div>
          ))}
        </div>
        <div
          style={{
            flex: "1 1 260px",
            display: "flex",
            flexDirection: "column",
            gap: "10px",
          }}
        >
          {s ? (
            <div
              style={{
                background: "#111827",
                border: `1px solid ${s.color}33`,
                borderTop: `2px solid ${s.color}`,
                borderRadius: "10px",
                padding: "16px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  marginBottom: "10px",
                }}
              >
                <span
                  style={{
                    color: s.color,
                    fontSize: "22px",
                    fontWeight: 700,
                    fontFamily: "monospace",
                  }}
                >
                  {s.n}.
                </span>
                <code
                  style={{ color: s.color, fontSize: "16px", fontWeight: 700 }}
                >
                  {s.kw}
                </code>
              </div>
              <p
                style={{
                  color: "#D1D5DB",
                  fontSize: "13.5px",
                  lineHeight: "1.75",
                  margin: "0 0 10px",
                }}
              >
                {s.desc}
              </p>
              <div
                style={{
                  background: s.color + "12",
                  border: `1px solid ${s.color}25`,
                  borderRadius: "6px",
                  padding: "8px 12px",
                }}
              >
                <span
                  style={{ color: s.color, fontSize: "11px", fontWeight: 700 }}
                >
                  MENTAL MODEL:{" "}
                </span>
                <span style={{ color: "#9CA3AF", fontSize: "12px" }}>
                  {s.tip}
                </span>
              </div>
            </div>
          ) : (
            <div
              style={{
                background: "#111827",
                border: "1px solid #1F2937",
                borderRadius: "10px",
                padding: "16px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                minHeight: "140px",
                color: "#374151",
                textAlign: "center",
                fontSize: "13px",
              }}
            >
              <div>
                <i
                  className="ti ti-hand-click"
                  style={{
                    fontSize: "28px",
                    display: "block",
                    margin: "0 auto 8px",
                  }}
                  aria-hidden="true"
                />
                Tap a step to see details
              </div>
            </div>
          )}
          <Code
            sql={`-- What you WRITE (logical order):
SELECT   dept, SUM(salary) AS total   -- 6th
FROM     employees                    -- 1st
JOIN     depts ON dept_id = depts.id  -- 2nd
WHERE    hire_date > '2020-01-01'     -- 3rd
GROUP BY dept                         -- 4th
HAVING   SUM(salary) > 200000         -- 5th
ORDER BY total DESC                   -- 8th
LIMIT    5;                           -- 9th`}
          />
          <Box title="The Classic Gotcha" color="#F87171">
            <code style={{ fontFamily: "monospace", color: "#F87171" }}>
              SELECT salary*1.1 AS bonus FROM emp WHERE bonus &gt; 5000
            </code>
            <br />
            <span style={{ color: "#F87171" }}>✗ FAILS</span> — WHERE (step 3)
            runs before SELECT (step 6). "bonus" doesn't exist yet!
            <br />
            <br />
            <span style={{ color: "#4EC9B0" }}>✓ Fix:</span>{" "}
            <code style={{ fontFamily: "monospace" }}>
              WHERE salary*1.1 &gt; 5000
            </code>{" "}
            — repeat the expression.
          </Box>
        </div>
      </div>
    </div>
  );
}

// ─── JOINS ────────────────────────────────────────────────────────────────────
const JOINS = {
  INNER: {
    c: "#569CD6",
    tag: "Intersection only",
    desc: "Only rows with a match in BOTH tables appear. No match on either side = row vanishes entirely.",
    when: "Both sides MUST have data. Missing link = row excluded.",
    sql: `SELECT e.name, d.name AS dept
FROM employees e
INNER JOIN departments d ON e.dept_id = d.id;`,
    rows: [
      ["Alice", "Engineering"],
      ["Bob", "Marketing"],
    ],
    note: "Dave (no dept_id) and HR (no employees) are both excluded.",
    vl: 0.12,
    vr: 0.12,
    vm: 0.9,
  },
  LEFT: {
    c: "#4EC9B0",
    tag: "All left + matched right",
    desc: "Every row from the LEFT table appears. Right side fills in where matched, NULL where not.",
    when: "Need all records from left, even without a right-side match. NULL = 'no match found'.",
    sql: `SELECT e.name, d.name AS dept
FROM employees e
LEFT JOIN departments d ON e.dept_id = d.id;
-- Dave has no dept → dept shows as NULL`,
    rows: [
      ["Alice", "Engineering"],
      ["Bob", "Marketing"],
      ["Dave", "NULL ←"],
    ],
    note: "Dave INCLUDED (NULL dept). HR dept excluded (no employees claim it).",
    vl: 0.85,
    vr: 0.1,
    vm: 0.85,
  },
  RIGHT: {
    c: "#F59E0B",
    tag: "All right + matched left",
    desc: "Every row from the RIGHT table appears. Left side fills in where matched, NULL where not.",
    when: "Need all records from right. Often rewritten as LEFT JOIN with tables swapped.",
    sql: `SELECT e.name, d.name AS dept
FROM employees e
RIGHT JOIN departments d ON e.dept_id = d.id;
-- HR has no employees → name shows as NULL`,
    rows: [
      ["Alice", "Engineering"],
      ["Bob", "Marketing"],
      ["NULL ←", "HR"],
    ],
    note: "HR dept INCLUDED (NULL employee). Dave excluded (not in any dept).",
    vl: 0.1,
    vr: 0.85,
    vm: 0.85,
  },
  FULL: {
    c: "#A78BFA",
    tag: "All rows from both",
    desc: "ALL rows from BOTH tables. Fills NULL on whichever side has no matching row.",
    when: "Complete audit — show everything, flag missing pieces with NULL.",
    sql: `SELECT e.name, d.name AS dept
FROM employees e
FULL OUTER JOIN departments d ON e.dept_id = d.id;`,
    rows: [
      ["Alice", "Engineering"],
      ["Bob", "Marketing"],
      ["Dave", "NULL ←"],
      ["NULL ←", "HR"],
    ],
    note: "Nothing excluded. Dave (NULL dept) + HR (NULL employee) both appear.",
    vl: 0.8,
    vr: 0.8,
    vm: 0.85,
  },
  CROSS: {
    c: "#F87171",
    tag: "Every pair (Cartesian)",
    desc: "Every row in A × every row in B. No ON needed. 3 employees × 3 depts = 9 rows. Can explode fast!",
    when: "Generating all combinations: size charts, schedules, multiplication tables.",
    sql: `-- 3 employees × 3 departments = 9 rows
SELECT e.name, d.name AS dept
FROM employees e
CROSS JOIN departments d;`,
    rows: [
      ["Alice", "Engineering"],
      ["Alice", "Marketing"],
      ["Alice", "HR"],
      ["Bob", "Engineering"],
      ["… (9 total)", ""],
    ],
    note: "100 employees × 100 depts = 10,000 rows. Use with care!",
    vl: null,
    vr: null,
    vm: null,
  },
  SELF: {
    c: "#34D399",
    tag: "Table joined to itself",
    desc: "Table is joined to ITSELF using two aliases. Used for hierarchies (employee → manager) or row comparisons.",
    when: "Org charts, parent-child trees, finding duplicates within the same table.",
    sql: `SELECT e.name AS employee, m.name AS manager
FROM employees e
LEFT JOIN employees m ON e.manager_id = m.id;
-- employees table used TWICE with different aliases`,
    rows: [
      ["Alice", "Carol (mgr)"],
      ["Bob", "Carol (mgr)"],
      ["Carol", "NULL (CEO)"],
    ],
    note: "Carol has no manager_id → NULL. Same table, two roles via aliasing.",
    vl: null,
    vr: null,
    vm: null,
  },
};

function Venn({ type, j }) {
  if (type === "CROSS")
    return (
      <svg width="170" height="110" viewBox="0 0 170 110">
        <rect
          x="8"
          y="14"
          width="66"
          height="74"
          rx="8"
          fill={j.c + "22"}
          stroke={j.c}
          strokeWidth="1.5"
        />
        <rect
          x="96"
          y="14"
          width="66"
          height="74"
          rx="8"
          fill={j.c + "22"}
          stroke={j.c}
          strokeWidth="1.5"
        />
        {[32, 51, 70].map((y) =>
          [23, 42, 60].map((x, xi) => (
            <line
              key={`l${y}${xi}`}
              x1={x}
              y1={y}
              x2={96}
              y2={y}
              stroke={j.c}
              strokeWidth="0.7"
              strokeDasharray="3,2"
              opacity="0.55"
            />
          )),
        )}
        {[32, 51, 70].map((y) =>
          [111, 130, 148].map((x, xi) => (
            <line
              key={`r${y}${xi}`}
              x1={74}
              y1={y}
              x2={x}
              y2={y}
              stroke={j.c}
              strokeWidth="0.7"
              strokeDasharray="3,2"
              opacity="0.55"
            />
          )),
        )}
        <text
          x="41"
          y="100"
          textAnchor="middle"
          style={{ fontSize: "10px", fill: j.c, fontFamily: "monospace" }}
        >
          A(3)
        </text>
        <text
          x="129"
          y="100"
          textAnchor="middle"
          style={{ fontSize: "10px", fill: j.c, fontFamily: "monospace" }}
        >
          B(3)
        </text>
        <text
          x="85"
          y="58"
          textAnchor="middle"
          style={{
            fontSize: "10px",
            fill: j.c,
            fontWeight: "700",
            fontFamily: "monospace",
          }}
        >
          = 9 rows
        </text>
      </svg>
    );
  if (type === "SELF")
    return (
      <svg width="170" height="115" viewBox="0 0 170 115">
        <rect
          x="18"
          y="10"
          width="134"
          height="60"
          rx="8"
          fill={j.c + "14"}
          stroke={j.c}
          strokeWidth="1.5"
        />
        <text
          x="85"
          y="30"
          textAnchor="middle"
          style={{
            fontSize: "11px",
            fill: j.c,
            fontWeight: "600",
            fontFamily: "monospace",
          }}
        >
          employees
        </text>
        <rect
          x="26"
          y="38"
          width="50"
          height="22"
          rx="5"
          fill={j.c + "28"}
          stroke={j.c}
          strokeWidth="1"
        />
        <rect
          x="94"
          y="38"
          width="50"
          height="22"
          rx="5"
          fill={j.c + "28"}
          stroke={j.c}
          strokeWidth="1"
        />
        <text
          x="51"
          y="53"
          textAnchor="middle"
          style={{ fontSize: "10px", fill: j.c, fontFamily: "monospace" }}
        >
          alias e
        </text>
        <text
          x="119"
          y="53"
          textAnchor="middle"
          style={{ fontSize: "10px", fill: j.c, fontFamily: "monospace" }}
        >
          alias m
        </text>
        <defs>
          <marker
            id="arr"
            markerWidth="6"
            markerHeight="6"
            refX="5"
            refY="3"
            orient="auto"
          >
            <path
              d="M0,0 L6,3 L0,6"
              fill="none"
              stroke={j.c}
              strokeWidth="1.2"
            />
          </marker>
        </defs>
        <path
          d="M51 60 Q51 100 119 100 Q119 100 119 60"
          fill="none"
          stroke={j.c}
          strokeWidth="1.5"
          strokeDasharray="5,3"
          markerEnd="url(#arr)"
        />
        <text
          x="85"
          y="112"
          textAnchor="middle"
          style={{ fontSize: "10px", fill: j.c, fontFamily: "monospace" }}
        >
          e.mgr_id = m.id
        </text>
      </svg>
    );
  const { vl, vr, vm, c } = j;
  const lx = 62,
    rx = 108,
    cy = 52,
    ry = 42,
    rx2 = 48;
  return (
    <svg width="170" height="115" viewBox="0 0 170 115">
      <defs>
        <clipPath id={`lc${type}`}>
          <ellipse cx={lx} cy={cy} rx={rx2} ry={ry} />
        </clipPath>
        <clipPath id={`rc${type}`}>
          <ellipse cx={rx} cy={cy} rx={rx2} ry={ry} />
        </clipPath>
      </defs>
      <ellipse
        cx={lx}
        cy={cy}
        rx={rx2}
        ry={ry}
        fill={c}
        fillOpacity={vl}
        stroke={c}
        strokeWidth="1.5"
      />
      <ellipse
        cx={rx}
        cy={cy}
        rx={rx2}
        ry={ry}
        fill={c}
        fillOpacity={vr}
        stroke={c}
        strokeWidth="1.5"
      />
      <ellipse
        cx={lx}
        cy={cy}
        rx={rx2}
        ry={ry}
        fill={c}
        fillOpacity={vm}
        clipPath={`url(#rc${type})`}
      />
      <text
        x="40"
        y={cy + 4}
        textAnchor="middle"
        style={{
          fontSize: "12px",
          fill: "white",
          fontWeight: "700",
          fontFamily: "monospace",
          dominantBaseline: "middle",
        }}
      >
        A
      </text>
      <text
        x="130"
        y={cy + 4}
        textAnchor="middle"
        style={{
          fontSize: "12px",
          fill: "white",
          fontWeight: "700",
          fontFamily: "monospace",
          dominantBaseline: "middle",
        }}
      >
        B
      </text>
      <text
        x="22"
        y="106"
        textAnchor="middle"
        style={{ fontSize: "9px", fill: c }}
      >
        Left table
      </text>
      <text
        x="148"
        y="106"
        textAnchor="middle"
        style={{ fontSize: "9px", fill: c }}
      >
        Right table
      </text>
    </svg>
  );
}

function Joins() {
  const [sel, setSel] = useState("INNER");
  const j = JOINS[sel];
  return (
    <div>
      <Box title="Mental Model" color="#569CD6">
        A JOIN creates a virtual mega-table by combining rows from multiple
        tables. The{" "}
        <code style={{ fontFamily: "monospace", color: "#569CD6" }}>ON</code>{" "}
        clause is the matching rule. The join <em>type</em> decides what happens
        to rows that don't match.
      </Box>
      <div
        style={{
          display: "flex",
          gap: "5px",
          flexWrap: "wrap",
          margin: "12px 0",
        }}
      >
        {Object.entries(JOINS).map(([k, v]) => (
          <button
            key={k}
            onClick={() => setSel(k)}
            style={{
              padding: "5px 12px",
              borderRadius: "6px",
              border: `1.5px solid ${sel === k ? v.c : "#1F2937"}`,
              background: sel === k ? v.c + "1A" : "#111827",
              color: sel === k ? v.c : "#6B7280",
              fontSize: "12px",
              fontWeight: sel === k ? 700 : 400,
              cursor: "pointer",
              fontFamily: "monospace",
              transition: "all 0.12s",
            }}
          >
            {k}
          </button>
        ))}
      </div>
      <div
        style={{
          display: "flex",
          gap: "14px",
          flexWrap: "wrap",
          alignItems: "flex-start",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "6px",
            flexShrink: 0,
          }}
        >
          <Venn type={sel} j={j} />
          <Tag color={j.c}>{j.tag}</Tag>
        </div>
        <div style={{ flex: "1 1 240px" }}>
          <p
            style={{
              color: "#D1D5DB",
              fontSize: "13.5px",
              lineHeight: "1.75",
              margin: "0 0 8px",
            }}
          >
            {j.desc}
          </p>
          <Box title="When to use" color={j.c}>
            {j.when}
          </Box>
        </div>
      </div>
      <Code sql={j.sql} />
      <div
        style={{
          background: "#111827",
          border: "1px solid #1F2937",
          borderRadius: "8px",
          overflow: "hidden",
          margin: "8px 0",
        }}
      >
        <div
          style={{
            background: "#0A0E1A",
            padding: "6px 12px",
            borderBottom: "1px solid #1F2937",
            display: "flex",
            gap: "10px",
          }}
        >
          <span
            style={{
              color: j.c,
              fontSize: "12px",
              fontWeight: 700,
              fontFamily: "monospace",
            }}
          >
            name
          </span>
          <span
            style={{
              color: j.c,
              fontSize: "12px",
              fontWeight: 700,
              fontFamily: "monospace",
            }}
          >
            dept
          </span>
        </div>
        {j.rows.map((r, i) => (
          <div
            key={i}
            style={{
              display: "flex",
              gap: "10px",
              padding: "5px 12px",
              borderBottom: "1px solid #0A0E1A",
              fontFamily: "monospace",
              fontSize: "12.5px",
            }}
          >
            <span
              style={{
                color: r[0].includes("NULL") ? j.c : "#D1D5DB",
                minWidth: "100px",
              }}
            >
              {r[0]}
            </span>
            <span
              style={{
                color:
                  r[1].includes("NULL") || r[1].includes("←") ? j.c : "#D1D5DB",
              }}
            >
              {r[1] || "—"}
            </span>
          </div>
        ))}
      </div>
      <p
        style={{
          color: "#4B5563",
          fontSize: "12px",
          fontStyle: "italic",
          margin: "4px 0 0 4px",
        }}
      >
        {j.note}
      </p>
    </div>
  );
}

// ─── WINDOW FUNCTIONS ─────────────────────────────────────────────────────────
const WDATA = [
  {
    nm: "Alice",
    dp: "Engineering",
    sal: 90000,
    rn: 1,
    rank: 1,
    dr: 1,
    lag: null,
    lead: 85000,
  },
  {
    nm: "Bob",
    dp: "Engineering",
    sal: 85000,
    rn: 2,
    rank: 2,
    dr: 2,
    lag: 90000,
    lead: 75000,
  },
  {
    nm: "Carol",
    dp: "Engineering",
    sal: 75000,
    rn: 3,
    rank: 3,
    dr: 3,
    lag: 85000,
    lead: null,
  },
  {
    nm: "Dave",
    dp: "Marketing",
    sal: 80000,
    rn: 1,
    rank: 1,
    dr: 1,
    lag: null,
    lead: 80000,
  },
  {
    nm: "Eve",
    dp: "Marketing",
    sal: 80000,
    rn: 2,
    rank: 1,
    dr: 1,
    lag: 80000,
    lead: 60000,
  },
  {
    nm: "Frank",
    dp: "Marketing",
    sal: 60000,
    rn: 3,
    rank: 3,
    dr: 2,
    lag: 80000,
    lead: null,
  },
];
const WFNS = [
  {
    k: "rn",
    label: "ROW_NUMBER()",
    c: "#569CD6",
    note: "Dave & Eve tied at 80k, but get unique numbers (1, 2). No ties ever.",
    sql: `ROW_NUMBER() OVER (PARTITION BY dept ORDER BY salary DESC)`,
  },
  {
    k: "rank",
    label: "RANK()",
    c: "#4EC9B0",
    note: "Dave & Eve both get 1. Frank jumps to 3 — rank 2 is SKIPPED (gap after tie).",
    sql: `RANK() OVER (PARTITION BY dept ORDER BY salary DESC)`,
  },
  {
    k: "dr",
    label: "DENSE_RANK()",
    c: "#FBBF24",
    note: "Dave & Eve both get 1. Frank gets 2 — NO gap. Dense = consecutive ranks.",
    sql: `DENSE_RANK() OVER (PARTITION BY dept ORDER BY salary DESC)`,
  },
  {
    k: "lag",
    label: "LAG(salary)",
    c: "#CE9178",
    note: "Looks BACK. First row in each partition = NULL (nothing before it).",
    sql: `LAG(salary) OVER (PARTITION BY dept ORDER BY salary DESC)`,
  },
  {
    k: "lead",
    label: "LEAD(salary)",
    c: "#C586C0",
    note: "Looks FORWARD. Last row in each partition = NULL (nothing after it).",
    sql: `LEAD(salary) OVER (PARTITION BY dept ORDER BY salary DESC)`,
  },
];

function WindowFunctions() {
  const [fn, setFn] = useState("rn");
  const f = WFNS.find((x) => x.k === fn);
  return (
    <div>
      <Box title="Mental Model" color="#4EC9B0">
        Regular aggregates (SUM, AVG) <strong>collapse</strong> rows into fewer
        rows. Window functions <strong>keep all rows</strong> and add a new
        computed column where each row can "see" its neighbors. Think: a sliding
        window of context for each row.
      </Box>

      <div style={{ margin: "10px 0" }}>
        <Code
          sql={`-- ANATOMY of a window function
SELECT name, dept, salary,
  ROW_NUMBER() OVER (          ← window function call
    PARTITION BY dept           ← split rows into groups (like GROUP BY but rows stay!)
    ORDER BY salary DESC        ← order rows within each partition
    ROWS BETWEEN                ← frame: which rows to look at
      UNBOUNDED PRECEDING       ←   from start of partition...
      AND CURRENT ROW           ←   ...up to current row
  ) AS row_num
FROM employees;`}
        />
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))",
          gap: "8px",
          margin: "8px 0 14px",
        }}
      >
        {[
          {
            kw: "PARTITION BY",
            desc: "Divides into groups. Each gets its own independent window. No rows collapse.",
            c: "#4EC9B0",
          },
          {
            kw: "ORDER BY",
            desc: "Orders rows within each partition. Controls who is 'previous' or 'next'.",
            c: "#569CD6",
          },
          {
            kw: "ROWS BETWEEN",
            desc: "Frame clause — which rows to include. Used for running totals, moving averages.",
            c: "#FBBF24",
          },
        ].map((b) => (
          <div
            key={b.kw}
            style={{
              background: "#111827",
              border: `1px solid ${b.c}22`,
              borderLeft: `2px solid ${b.c}`,
              borderRadius: "6px",
              padding: "10px",
            }}
          >
            <code
              style={{
                color: b.c,
                fontSize: "11px",
                display: "block",
                marginBottom: "4px",
              }}
            >
              {b.kw}
            </code>
            <p
              style={{
                color: "#6B7280",
                fontSize: "12px",
                margin: 0,
                lineHeight: "1.5",
              }}
            >
              {b.desc}
            </p>
          </div>
        ))}
      </div>

      <p style={{ color: "#6B7280", fontSize: "12px", margin: "0 0 6px" }}>
        Select a function to see how it handles the salary TIE (Dave & Eve both
        earn 80,000):
      </p>
      <div
        style={{
          display: "flex",
          gap: "5px",
          flexWrap: "wrap",
          marginBottom: "10px",
        }}
      >
        {WFNS.map((x) => (
          <button
            key={x.k}
            onClick={() => setFn(x.k)}
            style={{
              padding: "4px 11px",
              borderRadius: "6px",
              fontSize: "12px",
              cursor: "pointer",
              fontFamily: "monospace",
              border: `1.5px solid ${fn === x.k ? x.c : "#1F2937"}`,
              background: fn === x.k ? x.c + "1A" : "#111827",
              color: fn === x.k ? x.c : "#6B7280",
              fontWeight: fn === x.k ? 700 : 400,
              transition: "all 0.12s",
            }}
          >
            {x.label}
          </button>
        ))}
      </div>

      <div
        style={{
          background: "#111827",
          border: "1px solid #1F2937",
          borderRadius: "8px",
          overflow: "hidden",
          marginBottom: "8px",
        }}
      >
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            fontSize: "12.5px",
            fontFamily: "monospace",
          }}
        >
          <thead>
            <tr style={{ background: "#0A0E1A" }}>
              {["name", "dept", "salary", f.label].map((h) => (
                <th
                  key={h}
                  style={{
                    padding: "7px 10px",
                    textAlign: "left",
                    borderBottom: "1px solid #1F2937",
                    color: h === f.label ? f.c : "#4B5563",
                    fontSize: "11px",
                  }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {WDATA.map((r, i) => {
              const val = r[f.k];
              const isNull = val === null;
              const isTie =
                (i === 3 || i === 4) && (f.k === "rank" || f.k === "dr");
              return (
                <tr
                  key={i}
                  style={{
                    borderBottom:
                      i === 2 ? `2px dashed ${f.c}33` : "1px solid #0A0E1A",
                    background: isTie ? f.c + "0A" : "",
                  }}
                >
                  <td style={{ padding: "5px 10px", color: "#D1D5DB" }}>
                    {r.nm}
                  </td>
                  <td style={{ padding: "5px 10px", color: "#569CD6" }}>
                    {r.dp}
                  </td>
                  <td style={{ padding: "5px 10px", color: "#B5CEA8" }}>
                    {r.sal.toLocaleString()}
                  </td>
                  <td
                    style={{
                      padding: "5px 10px",
                      color: isNull ? "#F87171" : f.c,
                      fontWeight: isTie ? 700 : 400,
                    }}
                  >
                    {isNull
                      ? "NULL"
                      : typeof val === "number"
                        ? val.toLocaleString()
                        : val}
                    {isTie && f.k === "rank" && i === 3 ? " ← tie!" : ""}
                    {isTie && f.k === "dr" && i === 3 ? " ← tie!" : ""}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div
        style={{
          background: f.c + "0F",
          borderLeft: `2px solid ${f.c}`,
          padding: "8px 12px",
          borderRadius: "0 6px 6px 0",
          marginBottom: "8px",
        }}
      >
        <span style={{ color: f.c, fontSize: "11px", fontWeight: 700 }}>
          KEY INSIGHT:{" "}
        </span>
        <span style={{ color: "#9CA3AF", fontSize: "12.5px" }}>{f.note}</span>
      </div>
      <Code
        sql={`SELECT name, dept, salary,\n  ${f.sql} AS result\nFROM employees;`}
      />
      <Code
        sql={`-- Running total & dept average (frame control)
SELECT name, dept, salary,
  SUM(salary) OVER (
    PARTITION BY dept ORDER BY salary DESC
    ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
  ) AS running_total,
  AVG(salary) OVER (PARTITION BY dept) AS dept_avg
  -- No ORDER BY in AVG → frame = ALL rows in partition
FROM employees;`}
        caption="running_total grows row-by-row; dept_avg is same for all rows in same dept."
      />
    </div>
  );
}

// ─── GROUP BY & HAVING ────────────────────────────────────────────────────────
function GroupByHaving() {
  return (
    <div>
      <Box title="The Single Most Important Distinction" color="#FBBF24">
        <strong style={{ color: "#F87171" }}>WHERE</strong> filters individual
        rows <em>before</em> grouping (step 3). Cannot use aggregates.
        <br />
        <strong style={{ color: "#4EC9B0" }}>HAVING</strong> filters groups{" "}
        <em>after</em> grouping (step 5). CAN use aggregates.
      </Box>
      <Code
        sql={`-- ❌ WRONG: Cannot use aggregate in WHERE
SELECT dept, COUNT(*) FROM employees
WHERE COUNT(*) > 2      -- Error! COUNT runs AFTER WHERE (step 3 vs step 4)
GROUP BY dept;

-- ✅ CORRECT
SELECT dept, COUNT(*) AS headcount
FROM employees
WHERE salary > 40000    -- Filter rows first (step 3)
GROUP BY dept           -- Then group  (step 4)
HAVING COUNT(*) > 2;    -- Then filter groups (step 5)`}
      />

      <p
        style={{
          color: "#D1D5DB",
          fontSize: "13.5px",
          lineHeight: "1.75",
          margin: "10px 0 6px",
        }}
      >
        After GROUP BY, you can only SELECT columns that are either{" "}
        <strong>in the GROUP BY clause</strong> or wrapped in an{" "}
        <strong>aggregate function</strong>:
      </p>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "8px",
          margin: "0 0 10px",
        }}
      >
        {[
          {
            ok: true,
            items: [
              "Columns listed in GROUP BY",
              "COUNT(*), SUM(col), AVG(col), MAX, MIN",
              "Expressions of the above",
              "Constants",
            ],
          },
          {
            ok: false,
            items: [
              "Columns NOT in GROUP BY",
              "Non-aggregated data from collapsed rows",
              "Window functions (use subquery/CTE)",
              "Aliases defined in SELECT",
            ],
          },
        ].map((g, gi) => (
          <div
            key={gi}
            style={{
              background: "#111827",
              border: `1px solid ${g.ok ? "#4EC9B022" : "#F8717122"}`,
              borderRadius: "8px",
              padding: "10px",
            }}
          >
            <p
              style={{
                color: g.ok ? "#4EC9B0" : "#F87171",
                fontSize: "11px",
                fontWeight: 700,
                margin: "0 0 6px",
              }}
            >
              {g.ok ? "✓ ALLOWED" : "✗ NOT ALLOWED"}
            </p>
            {g.items.map((it, i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  gap: "6px",
                  marginBottom: "4px",
                  fontSize: "12.5px",
                  color: "#9CA3AF",
                }}
              >
                <span
                  style={{ color: g.ok ? "#4EC9B0" : "#F87171", flexShrink: 0 }}
                >
                  {g.ok ? "✓" : "✗"}
                </span>
                {it}
              </div>
            ))}
          </div>
        ))}
      </div>
      <Code
        sql={`-- Full example: GROUP BY + HAVING + aggregate
SELECT 
  dept,                          -- ✓ In GROUP BY
  COUNT(*)         AS headcount, -- ✓ Aggregate
  AVG(salary)      AS avg_sal,   -- ✓ Aggregate
  MAX(salary)      AS top_sal,   -- ✓ Aggregate
  MIN(hire_date)   AS earliest,  -- ✓ Aggregate
  -- name                        -- ✗ NOT in GROUP BY → Error!
FROM employees
WHERE hire_date >= '2020-01-01'  -- Filter rows first
GROUP BY dept
HAVING COUNT(*) >= 3             -- Only depts with 3+ people
   AND AVG(salary) > 60000       -- AND high avg salary
ORDER BY avg_sal DESC;`}
      />

      <Box title="ROLLUP — Subtotals for Free" color="#A78BFA">
        <code style={{ fontFamily: "monospace", color: "#A78BFA" }}>
          GROUP BY ROLLUP(dept, role)
        </code>{" "}
        automatically adds subtotal rows for each group level + a grand total.
        <Code
          sql={`SELECT dept, role, SUM(salary)
FROM employees
GROUP BY ROLLUP(dept, role);
-- Produces: per (dept,role), per dept subtotal, grand total`}
        />
      </Box>
    </div>
  );
}

// ─── COLLATE ──────────────────────────────────────────────────────────────────
function Collate() {
  return (
    <div>
      <Box title="What is COLLATE?" color="#C586C0">
        COLLATE defines <strong>string comparison rules</strong> — case
        sensitivity, accent sensitivity, and locale-specific sort order.
        Databases have a default collation; COLLATE overrides it per-query or
        per-column.
      </Box>
      <Code
        sql={`-- SQLite: NOCASE for case-insensitive match
SELECT * FROM users WHERE username = 'alice' COLLATE NOCASE;
-- Matches: 'alice', 'Alice', 'ALICE', 'aLiCe'

-- PostgreSQL: case-sensitive by default
SELECT * FROM users WHERE name = 'Alice';      -- Only exact 'Alice'
SELECT * FROM users WHERE name ILIKE 'alice';  -- Case-insensitive (PG only)

-- MySQL: specify collation per comparison
SELECT * FROM t WHERE col COLLATE utf8_general_ci = 'café';
-- _ci = case-insensitive | _cs = case-sensitive | _bin = binary exact`}
      />

      <Code
        sql={`-- Sorting: COLLATE changes sort order
-- Default binary: 'B','C','a','b' (UPPERCASE sorts before lowercase!)

SELECT name FROM users
ORDER BY name COLLATE NOCASE;  -- 'a'/'A' before 'b'/'B' etc.

-- PostgreSQL locale-aware sort
ORDER BY name COLLATE "en-US-x-icu";

-- Accent sensitivity:
-- utf8_general_ci: 'é' = 'e' (accent ignored — less precise)
-- utf8_bin:        'é' ≠ 'e' (exact bytes — more strict)`}
      />

      <div
        style={{
          background: "#111827",
          border: "1px solid #1F2937",
          borderRadius: "8px",
          overflow: "hidden",
          margin: "10px 0",
        }}
      >
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            fontSize: "12px",
            fontFamily: "monospace",
          }}
        >
          <thead>
            <tr style={{ background: "#0A0E1A" }}>
              {[
                "Database",
                "Collation",
                "Case-sensitive",
                "Accent-sensitive",
                "Notes",
              ].map((h) => (
                <th
                  key={h}
                  style={{
                    padding: "7px 10px",
                    textAlign: "left",
                    borderBottom: "1px solid #1F2937",
                    color: "#4B5563",
                    fontSize: "11px",
                  }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[
              [
                "SQLite",
                "BINARY",
                "Yes",
                "Yes",
                "Default — exact byte comparison",
              ],
              ["SQLite", "NOCASE", "No", "Yes", "Built-in, ASCII only"],
              ["MySQL", "utf8_general_ci", "No", "No", "Common default, fast"],
              ["MySQL", "utf8_bin", "Yes", "Yes", "Exact byte matching"],
              ["PostgreSQL", "default", "Yes", "Yes", "C locale, byte order"],
              ["PostgreSQL", "en-US-x-icu", "No", "No", "ICU locale-aware"],
              ["SQL Server", "Latin1_CI_AS", "No", "Yes", "CI=case, AS=accent"],
              ["SQL Server", "Latin1_CS_AS", "Yes", "Yes", "Fully strict"],
            ].map((r, i) => (
              <tr key={i} style={{ borderBottom: "1px solid #0A0E1A" }}>
                <td style={{ padding: "5px 10px", color: "#C586C0" }}>
                  {r[0]}
                </td>
                <td style={{ padding: "5px 10px", color: "#DCDCAA" }}>
                  {r[1]}
                </td>
                <td
                  style={{
                    padding: "5px 10px",
                    color: r[2] === "Yes" ? "#4EC9B0" : "#F87171",
                  }}
                >
                  {r[2]}
                </td>
                <td
                  style={{
                    padding: "5px 10px",
                    color: r[3] === "Yes" ? "#4EC9B0" : "#F87171",
                  }}
                >
                  {r[3]}
                </td>
                <td style={{ padding: "5px 10px", color: "#4B5563" }}>
                  {r[4]}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── CTEs & SUBQUERIES ────────────────────────────────────────────────────────
function CTEs() {
  const [showRec, setShowRec] = useState(false);
  return (
    <div>
      <Box title="CTE Mental Model" color="#4EC9B0">
        A CTE (Common Table Expression) = a named temporary result set scoped to
        ONE query. Think of it as giving a subquery a meaningful name and
        hoisting it to the top. Makes complex queries readable, debuggable
        step-by-step, and self-documenting.
      </Box>
      <Code
        sql={`-- WITHOUT CTE: nested mess, hard to debug
SELECT * FROM (
  SELECT dept, AVG(salary) AS avg_sal
  FROM (SELECT * FROM employees WHERE active = 1) t
  GROUP BY dept
) t2 WHERE avg_sal > 70000;

-- WITH CTE: same result, crystal clear
WITH active_employees AS (
  SELECT * FROM employees
  WHERE active = 1          -- Step 1: filter
),
dept_stats AS (
  SELECT dept, AVG(salary) AS avg_sal
  FROM active_employees     -- Step 2: uses previous CTE!
  GROUP BY dept
)
SELECT * FROM dept_stats    -- Step 3: main query
WHERE avg_sal > 70000;`}
      />

      <Code
        sql={`-- Chaining CTEs: like a pipeline of steps
WITH 
raw AS (
  SELECT emp_id, dept, salary
  FROM employees WHERE hire_date >= '2022-01-01'
),
stats AS (
  SELECT dept, COUNT(*) AS n, AVG(salary) AS avg_sal
  FROM raw GROUP BY dept
),
ranked AS (
  SELECT *, RANK() OVER (ORDER BY avg_sal DESC) AS rnk
  FROM stats
)
SELECT * FROM ranked WHERE rnk <= 3;  -- Top 3 depts`}
        caption="Each CTE can reference any CTE defined before it. Build complexity incrementally."
      />

      <button
        onClick={() => setShowRec(!showRec)}
        style={{
          padding: "7px 14px",
          borderRadius: "7px",
          cursor: "pointer",
          border: "1.5px solid #4EC9B0",
          background: showRec ? "#4EC9B014" : "transparent",
          color: "#4EC9B0",
          fontSize: "12px",
          fontWeight: 600,
          marginTop: "4px",
        }}
      >
        {showRec ? "▼" : "▶"} Recursive CTEs (Hierarchies)
      </button>

      {showRec && (
        <>
          <Box color="#4EC9B0" style={{ marginTop: "10px" }}>
            Recursive CTEs traverse tree/hierarchy data (org charts, bill of
            materials, file paths). Two parts:{" "}
            <strong style={{ color: "#4EC9B0" }}>anchor</strong> (base case) +{" "}
            <strong style={{ color: "#4EC9B0" }}>recursive member</strong>{" "}
            (references the CTE itself).
          </Box>
          <Code
            sql={`WITH RECURSIVE org AS (
  -- ANCHOR: start from the top (CEO, no manager)
  SELECT id, name, manager_id, 0 AS depth
  FROM employees WHERE manager_id IS NULL

  UNION ALL

  -- RECURSIVE: find direct reports of each found person
  SELECT e.id, e.name, e.manager_id, o.depth + 1
  FROM employees e
  JOIN org o ON e.manager_id = o.id    -- references itself!
)
SELECT
  REPEAT('  ', depth) || name AS tree_view,
  depth
FROM org ORDER BY depth, name;
-- Output:
-- Carol              (depth 0 — CEO)
--   Alice            (depth 1)
--   Bob              (depth 1)
--     Dave           (depth 2 — Bob's report)`}
          />
        </>
      )}

      <Box
        title="Subquery Placement Types"
        color="#CE9178"
        style={{ marginTop: "12px" }}
      >
        <Code
          sql={`-- 1. FROM subquery (derived table) — returns a table
SELECT dept, avg_sal FROM (
  SELECT dept, AVG(salary) AS avg_sal
  FROM employees GROUP BY dept
) AS sub WHERE avg_sal > 70000;     -- alias required!

-- 2. WHERE subquery — compare against a value/set
SELECT name FROM employees
WHERE salary > (SELECT AVG(salary) FROM employees);

-- 3. EXISTS / NOT EXISTS — correlated, fast
SELECT d.name FROM departments d
WHERE EXISTS (
  SELECT 1 FROM employees e
  WHERE e.dept_id = d.id AND e.salary > 100000
);

-- IN vs EXISTS: IN loads all values then checks;
-- EXISTS stops at first match → faster for large sets`}
        />
      </Box>

      <Box title="CTE vs Subquery — When to use which?" color="#CE9178">
        <strong style={{ color: "#4EC9B0" }}>CTE:</strong> logic is reused in
        same query, query is complex, you want readability, debugging
        step-by-step.
        <br />
        <strong style={{ color: "#CE9178" }}>Subquery:</strong> single use,
        simple one-level filter, IN/EXISTS patterns.
        <br />
        Modern optimizers usually treat them the same. Default to CTEs for
        anything non-trivial.
      </Box>
    </div>
  );
}

// ─── APP SHELL ────────────────────────────────────────────────────────────────
const TABS = [
  {
    id: "exec",
    label: "Execution Order",
    icon: "ti-player-play",
    comp: ExecutionOrder,
  },
  { id: "joins", label: "JOINs", icon: "ti-arrows-join", comp: Joins },
  {
    id: "window",
    label: "Window Functions",
    icon: "ti-layout-columns",
    comp: WindowFunctions,
  },
  {
    id: "group",
    label: "GROUP BY & HAVING",
    icon: "ti-layout-rows",
    comp: GroupByHaving,
  },
  { id: "col", label: "COLLATE", icon: "ti-text-direction-ltr", comp: Collate },
  { id: "cte", label: "CTEs & Subqueries", icon: "ti-git-branch", comp: CTEs },
];

export default function App() {
  const [tab, setTab] = useState("exec");
  const t = TABS.find((x) => x.id === tab);
  const Comp = t.comp;
  return (
    <div
      style={{
        background: "#0D1117",
        color: "#D1D5DB",
        minHeight: "100vh",
        fontFamily: "system-ui,sans-serif",
      }}
    >
      {/* Header */}
      <div
        style={{
          background: "#161B22",
          borderBottom: "1px solid #1F2937",
          padding: "0 16px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            padding: "8px 0 0",
            marginBottom: "-1px",
          }}
        >
          <span
            style={{
              color: "#4EC9B0",
              fontWeight: 700,
              fontSize: "13px",
              fontFamily: "monospace",
              marginRight: "8px",
            }}
          >
            SQL MASTERY
          </span>
          {TABS.map((x) => (
            <button
              key={x.id}
              onClick={() => setTab(x.id)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "5px",
                padding: "6px 12px",
                borderRadius: "6px 6px 0 0",
                fontSize: "12px",
                cursor: "pointer",
                border: `1px solid ${tab === x.id ? "#1F2937" : "transparent"}`,
                borderBottom: "none",
                background: tab === x.id ? "#0D1117" : "transparent",
                color: tab === x.id ? "#E6EDF3" : "#6B7280",
                fontWeight: tab === x.id ? 600 : 400,
                transition: "color 0.12s",
              }}
            >
              <i
                className={`ti ${x.icon}`}
                style={{ fontSize: "13px" }}
                aria-hidden="true"
              />
              <span style={{ display: "none" }} className="sm-show">
                {x.label}
              </span>
              <span style={{ fontSize: "11px" }}>{x.label}</span>
            </button>
          ))}
        </div>
      </div>
      {/* Content */}
      <div
        style={{
          maxWidth: "820px",
          margin: "0 auto",
          padding: "20px 16px 40px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            marginBottom: "16px",
            paddingBottom: "14px",
            borderBottom: "1px solid #1F2937",
          }}
        >
          <i
            className={`ti ${t.icon}`}
            style={{ fontSize: "20px", color: "#4EC9B0" }}
            aria-hidden="true"
          />
          <h2
            style={{
              color: "#E6EDF3",
              fontSize: "18px",
              fontWeight: 700,
              margin: 0,
            }}
          >
            {t.label}
          </h2>
        </div>
        <Comp />
      </div>
    </div>
  );
}
