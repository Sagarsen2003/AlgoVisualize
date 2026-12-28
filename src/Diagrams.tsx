import type { Row, Frame } from "./trace.ts";

export function Ring({ row }: { row: Row }) {
  const n = row.cells.length;
  const positions = row.cells.map((_, i) => {
    const angle = (2 * Math.PI * i) / n;
    return [200 + 134 * Math.sin(angle), 141 - 107 * Math.cos(angle)];
  });
  const active = (i: number) => row.points?.find((p) => p[0] === i);
  return (
    <svg
      className="ring"
      viewBox="0 0 400 282"
      role="img"
      aria-label={"Circular array " + row.cells.join(", ")}
    >
      {positions.map(([x, y], i) => {
        const next = (i + 1) % n;
        const [nx, ny] = positions[next];
        const highlighted =
          (active(i)?.[1] === "i" && active(next)) ||
          (row.marks?.[i] && row.marks?.[next]);
        const path =
          n === 2
            ? "M" +
              x +
              " " +
              y +
              " C" +
              (i ? 30 : 370) +
              " " +
              y +
              " " +
              (i ? 30 : 370) +
              " " +
              ny +
              " " +
              nx +
              " " +
              ny
            : "M" + x + " " + y + " L" + nx + " " + ny;
        return (
          <path
            key={i}
            d={path}
            fill="none"
            stroke={highlighted ? "var(--accent)" : "var(--border)"}
            strokeWidth={highlighted ? 4 : 2}
            strokeDasharray={i === n - 1 ? "6 4" : ""}
          />
        );
      })}
      {positions.map(([x, y], i) => {
        const color = active(i)?.[2] ?? row.marks?.[i] ?? "";
        return (
          <g className={color} key={i}>
            <circle
              cx={x}
              cy={y}
              r={n > 10 ? 21 : 25}
              stroke="var(--point,var(--border))"
              strokeWidth={2}
              fill="var(--wash,var(--panel))"
            />
            <text
              x={x}
              y={y + 5}
              fill="var(--ink)"
              textAnchor="middle"
              fontSize={n > 10 ? 13 : 16}
              fontWeight={650}
            >
              {row.cells[i]}
            </text>
          </g>
        );
      })}
      <text
        x="200"
        y="136"
        fontWeight="600"
        fill="var(--ink)"
        fontSize="15"
        textAnchor="middle"
      >
        Circular array
      </text>
      <text
        x="200"
        y="158"
        fill="var(--muted)"
        fontSize="13"
        textAnchor="middle"
      >
        {row.points?.length === 2
          ? "Index " + row.points[0][0] + " → " + row.points[1][0]
          : n + " elements"}
      </text>
    </svg>
  );
}
export function Branch({ frame }: { frame: Frame }) {
  const row = frame.rows[0],
    root = Math.floor(Number(frame.vars.curr) / 10);
  const count = row.cells.length;
  const width = Math.max(200, count * 50);
  return (
    <svg
      className="branch"
      viewBox={"0 0 " + width + " 132"}
      style={{ maxWidth: width }}
      role="img"
      aria-label={row.label}
    >
      {row.cells
        .map((cell, i) => ({ cell, i }))
        .sort(
          (a, b) =>
            Number(row.marks?.[a.i] === "blue") -
            Number(row.marks?.[b.i] === "blue"),
        )
        .map(({ cell, i }) => {
          const x = width / 2 + (i - (count - 1) / 2) * 50;
          const selected = row.marks?.[i] === "blue";
          return (
            <g key={i}>
              <path
                d={"M" + width / 2 + " 36 V62 H" + x + " V90"}
                stroke={selected ? "var(--accent)" : "var(--border)"}
                strokeWidth={2}
                fill="none"
              />
              <rect
                x={x - 20}
                y="88"
                width="40"
                height="40"
                rx="9"
                fill={selected ? "#285ef5" : "var(--panel)"}
                stroke={selected ? "#285ef5" : "var(--border)"}
              />
              <text
                x={x}
                y="113"
                textAnchor="middle"
                fontSize="15"
                fontWeight="600"
                fill={selected ? "white" : "var(--ink)"}
              >
                {cell}
              </text>
            </g>
          );
        })}
      <rect
        x={width / 2 - 32}
        y="2"
        rx="9"
        width="64"
        height="36"
        fill="var(--tint)"
        stroke="var(--accent)"
      />
      <text
        x={width / 2}
        y="25"
        textAnchor="middle"
        fontSize="15"
        fill="var(--accent)"
        fontWeight="600"
      >
        {root || "Root"}
      </text>
    </svg>
  );
}
export function Histogram({ row }: { row: Row }) {
  const pairs = row.cells.map((x) => String(x).split(" × "));
  const max = Math.max(...pairs.map((p) => +p[1]));
  return (
    <div className="histogram">
      {pairs.map(([key, value], i) => (
        <div className={"bar " + (row.marks?.[i] ?? "")} key={key}>
          <strong>{value}</strong>
          <div style={{ height: (+value / max) * 90 + "px" }} />
          <span>{key}</span>
        </div>
      ))}
    </div>
  );
}
export function Squares({ x }: { x: number }) {
  const root = Math.sqrt(x),
    side = Math.floor(root);
  return (
    <div className="squares">
      {[side, side + 1].map((n) => (
        <div key={n} className={n === side ? "teal" : "orange"}>
          <div
            style={{
              width: Math.max(1, (n / (side + 1)) * 110),
              backgroundSize:
                100 / Math.min(16, n || 1) +
                "% " +
                100 / Math.min(16, n || 1) +
                "%",
            }}
            className={n > 16 ? "solid-square" : ""}
          />
          <span>
            {n}² = {n * n}
          </span>
        </div>
      ))}
    </div>
  );
}
