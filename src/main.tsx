import { useEffect, useLayoutEffect, useState, useRef, useMemo } from "react";
import { Ring, Branch, Histogram, Squares } from "./Diagrams";
import type { ReactNode, CSSProperties } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowDown,
  ArrowUpRight,
  Bookmark,
  BookOpen,
  Check,
  ChevronDown,
  ChevronsDownUp,
  ChevronsUpDown,
  Clock3,
  Code2,
  Copy,
  Database,
  ExternalLink,
  Github,
  Lightbulb,
  Maximize,
  Menu,
  Minimize,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  Search,
  SkipBack,
  SkipForward,
  Target,
  X,
  ChartNoAxesColumn,
  Columns3,
  Layers,
  Network,
  ScanSearch,
  SquareRadical,
  WholeWord,
  Workflow,
  PanelsTopLeft,
  ArrowRight,
} from "lucide-react";
import { repo, problems, topics, type Problem } from "./catalog.ts";
import { trace, cleanCode, type Row, type Frame } from "./trace.ts";
import "@fontsource-variable/inter";
import "./styles.css";

const java = import.meta.glob("./java/*.java", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;
const urlFor = (p: Problem) =>
  "https://leetcode.com/problems/" +
  p.name.toLowerCase().replace("sqrt(x)", "sqrtx").replaceAll(" ", "-") +
  "/";
const sourceFor = (p: Problem) => repo + "/blob/main/" + p.file;
const topicIcons = [
  ScanSearch,
  Columns3,
  WholeWord,
  SquareRadical,
  Workflow,
  Layers,
  PanelsTopLeft,
  ChartNoAxesColumn,
  Network,
];
const savedKey = "algovisualize:saved";
function readPref(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function writePref(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* Storage can be disabled for file URLs. Keep this session usable. */
  }
}
function readSaved(): number[] {
  try {
    // Keep bookmarks for people who used the app before the rename.
    const ids = JSON.parse(
      readPref(savedKey) ?? readPref("algolens:saved") ?? "[]",
    );
    return Array.isArray(ids) ? ids : [];
  } catch {
    return [];
  }
}
function matches(p: Problem, q: string) {
  return (
    p.id +
    " " +
    p.name +
    " " +
    p.topic +
    " " +
    p.difficulty +
    " " +
    p.file
  )
    .toLowerCase()
    .includes(q.trim().toLowerCase().replace(/^#/, ""));
}
function TopicIcon({ topic }: { topic: string }) {
  const index = topics.indexOf(topic),
    Icon = topicIcons[index];
  return <Icon className={"topic-icon c" + index} size={18} />;
}
function Button({
  label,
  children,
  onClick,
  disabled,
  className = "",
}: {
  label: string;
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      className={"icon " + className}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
function Difficulty({ p }: { p: Problem }) {
  return (
    <span className={"difficulty " + p.difficulty}>
      <i />
      {p.difficulty}
    </span>
  );
}
function SearchBox({
  query,
  setQuery,
}: {
  query: string;
  setQuery: (s: string) => void;
}) {
  return (
    <label className="search">
      <Search size={17} />
      <input
        type="search"
        placeholder="Search problems..."
        aria-label="Search problems"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {!query && <kbd>/</kbd>}
    </label>
  );
}
type IndexProps = {
  current: Problem;
  query: string;
  setQuery: (s: string) => void;
  close: () => void;
};
function Explorer({ current, query, setQuery, close }: IndexProps) {
  const [open, setOpen] = useState([topics[0], topics[1], current.topic]);
  useEffect(() => {
    setOpen((old) =>
      old.includes(current.topic) ? old : [...old, current.topic],
    );
  }, [current]);
  useEffect(() => {
    document
      .querySelector(".problem-link.active")
      ?.scrollIntoView({ block: "nearest" });
  }, [current]);
  const results = problems.filter((p) => matches(p, query));
  const expanded = !!query || open.length > 0;
  return (
    <>
      <div className="side-head">
        <div className="side-title">
          Problems <span className="count">{problems.length}</span>
          <Button className="mobile" label="Close topics" onClick={close}>
            <X />
          </Button>
        </div>
        <SearchBox query={query} setQuery={setQuery} />
        <div className="topics-label">
          {query ? results.length + " results" : "Topics"}
          <Button
            label={expanded ? "Collapse all" : "Expand all"}
            onClick={() => {
              setQuery("");
              setOpen(expanded ? [] : topics);
            }}
          >
            {expanded ? <ChevronsDownUp /> : <ChevronsUpDown />}
          </Button>
        </div>
      </div>
      <div className="topics">
        {topics.map((t) => {
          const group = results.filter((p) => p.topic === t);
          const visible = query || open.includes(t);
          return (
            group.length > 0 && (
              <div className="topic" key={t}>
                <button
                  className="topic-toggle"
                  aria-expanded={!!visible}
                  onClick={() => {
                    setQuery("");
                    setOpen(
                      visible ? open.filter((x) => x !== t) : [...open, t],
                    );
                  }}
                >
                  <TopicIcon topic={t} />
                  <span>{t}</span>
                  <small>{group.length}</small>
                  <ChevronDown size={14} className={visible ? "rotated" : ""} />
                </button>
                {visible && (
                  <div className="links">
                    {group.map((p) => (
                      <a
                        key={p.id}
                        title={p.name + " · " + p.difficulty}
                        href={"#" + p.id}
                        onClick={() => {
                          close();
                          setQuery("");
                        }}
                        className={
                          "problem-link " +
                          (current.id === p.id ? "active" : "")
                        }
                        aria-current={current.id === p.id ? "page" : undefined}
                      >
                        <span>{p.id}.</span>
                        <span>{p.name}</span>
                        <i aria-label={p.difficulty} className={p.difficulty} />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            )
          );
        })}
        {results.length === 0 && (
          <p className="empty-side">No matching problems.</p>
        )}
      </div>
    </>
  );
}
function Library({
  saved,
  onlySaved,
  toggle,
}: {
  saved: number[];
  onlySaved: boolean;
  toggle: (id: number) => void;
}) {
  const [q, setQ] = useState(""),
    [level, setLevel] = useState("All difficulties"),
    [topic, setTopic] = useState("All topics");
  const list = problems.filter(
    (p) =>
      (!onlySaved || saved.includes(p.id)) &&
      matches(p, q) &&
      (topic === "All topics" || topic === p.topic) &&
      (level === "All difficulties" || p.difficulty === level),
  );
  return (
    <main className="library">
      <h1>
        {onlySaved ? "Saved problems" : "Problem library"}{" "}
        <span className="count">{list.length}</span>
      </h1>
      <div className="filters">
        <SearchBox query={q} setQuery={setQ} />
        <Dropdown
          label="Topic"
          options={["All topics", ...topics]}
          value={topic}
          change={setTopic}
        />
        <Dropdown
          label="Difficulty"
          options={["All difficulties", "Easy", "Medium", "Hard"]}
          value={level}
          change={setLevel}
        />
      </div>
      {topics.map((t) => {
        const group = list.filter((p) => p.topic === t);
        return (
          group.length > 0 && (
            <section key={t} className="card index-group">
              <h2>
                <TopicIcon topic={t} />
                {t}
                <span className="count">{group.length}</span>
              </h2>
              {group.map((p) => (
                <div key={p.id} className="index-row">
                  <a href={"#" + p.id}>
                    <span>{p.id}.</span>
                    {p.name}
                    <Difficulty p={p} />
                  </a>
                  <Save
                    saved={saved.includes(p.id)}
                    onClick={() => toggle(p.id)}
                  />
                </div>
              ))}
            </section>
          )
        );
      })}
      {!list.length && (
        <section className="card empty">
          <Bookmark />
          <h2>
            {onlySaved && !saved.length
              ? "No saved problems yet"
              : "No matching problems"}
          </h2>
          {onlySaved && !saved.length ? (
            <>
              <p>Bookmark a problem to find it here on this device.</p>
              <a href="#library">
                Browse the library <ArrowRight />
              </a>
            </>
          ) : (
            <button
              className="outline"
              onClick={() => {
                setQ("");
                setLevel("All difficulties");
                setTopic("All topics");
              }}
            >
              Clear filters
            </button>
          )}
        </section>
      )}
    </main>
  );
}
function Save({ saved, onClick }: { saved: boolean; onClick: () => void }) {
  return (
    <Button
      className={"outline " + (saved ? "saved" : "")}
      label={saved ? "Remove from saved" : "Save problem"}
      onClick={onClick}
    >
      <Bookmark fill={saved ? "currentColor" : "none"} />
    </Button>
  );
}
function Dropdown({
  label,
  value,
  options,
  change,
}: {
  label: string;
  value: string;
  options: string[];
  change: (v: string) => void;
}) {
  return (
    <label className="dropdown">
      {value}
      <ChevronDown size={15} />
      <select
        aria-label={label}
        value={value}
        onChange={(e) => change(e.target.value)}
      >
        {options.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
    </label>
  );
}
function Editor({
  p,
  input,
  close,
  apply,
}: {
  p: Problem;
  input: string[];
  close: () => void;
  apply: (data: string[]) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [fields, setFields] = useState(input),
    [error, setError] = useState("");
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  return (
    <dialog
      ref={dialog}
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
      aria-label="Edit input"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          try {
            trace(p, fields);
            apply(fields);
          } catch (err) {
            setError((err as Error).message);
          }
        }}
      >
        <h2>
          <Pencil />
          Edit input
          <Button label="Close editor" onClick={close}>
            <X />
          </Button>
        </h2>
        <p>
          {p.id}. {p.name}
        </p>
        {fields.map((x, i) => (
          <label key={i}>
            {p.fields[i]}
            <input
              autoFocus={i === 0}
              value={x}
              maxLength={120}
              onChange={(e) => {
                setError("");
                setFields(fields.map((v, j) => (j === i ? e.target.value : v)));
              }}
            />
            <small>Example: {p.examples[0][i]}</small>
          </label>
        ))}
        {error && <p role="alert">{error}</p>}
        <footer>
          <button type="button" className="outline" onClick={close}>
            Cancel
          </button>
          <button className="primary">Apply input</button>
        </footer>
      </form>
    </dialog>
  );
}
function DiagramRow({ row }: { row: Row }) {
  const points = row.points ?? [];
  return (
    <div
      className={
        "diagram-row " +
        (points.length ? "pointers " : "") +
        (row.cells.length > 9 ? "compact " : "") +
        (row.indexed === false ? "unindexed" : "")
      }
    >
      {row.label && <div className="row-label">{row.label}</div>}
      <div className="cells">
        {row.cells.length === 0 && <span className="empty-value">empty</span>}
        {row.cells.map((value, i) => {
          const pointers = points.filter(([position]) => position === i);
          const color =
            pointers.find((p) => p[2] === "blue")?.[2] ??
            pointers[0]?.[2] ??
            row.marks?.[i] ??
            "";
          return (
            <div key={i} className={"slot " + color}>
              {pointers.length > 0 && (
                <span
                  className="pointer"
                  title={pointers.map(([, name]) => name).join(" · ")}
                >
                  <b>
                    {pointers.length > 1
                      ? pointers
                          .map(([, name]) => name[0].toUpperCase())
                          .join("/")
                      : pointers[0][1]}
                  </b>
                  <ArrowDown size={22} strokeWidth={2.2} />
                </span>
              )}
              <div className="cell">{value === " " ? "␣" : value}</div>
              {row.indexed !== false && <span className="idx">{i}</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
function Diagram({
  frame,
  p,
  input,
}: {
  frame: Frame;
  p: Problem;
  input: string[];
}) {
  return (
    <div
      className={
        "canvas problem-" + p.id + " " + (frame.rows.length > 1 ? "multi" : "")
      }
    >
      {p.fields.length > 1 && (
        <div className="parameter">
          <Target size={16} />
          {p.fields[1]} <span>=</span> <strong>{input[1]}</strong>
        </div>
      )}
      {p.id === 69 && <Squares x={Number(input[0])} />}
      {frame.rows.map((row, i) => {
        if (p.id === 3423) return <Ring row={row} key={i} />;
        if (p.id === 386 && i === 0 && frame.rows.length > 1)
          return <Branch frame={frame} key={i} />;
        if (p.id === 3442 && row.label === "Frequency")
          return <Histogram row={row} key={i} />;
        return <DiagramRow row={row} key={i} />;
      })}
    </div>
  );
}
function highlight(line: string) {
  return line
    .split(
      /(\b(?:class|public|private|return|if|else|int|char|boolean|long|double|void|for|while|new|true|false|break|continue|static)\b|\b[A-Z]\w*\b|\b\d+\b|\w+(?=\()|"[^"]*"|'[^']*')/g,
    )
    .map((x, i) =>
      i % 2 ? (
        <span
          key={i}
          className={
            /^[A-Z]/.test(x)
              ? "type"
              : /^\d/.test(x)
                ? "number"
                : /^["']/.test(x)
                  ? "string"
                  : line.includes(x + "(")
                    ? "method"
                    : "keyword"
          }
        >
          {x}
        </span>
      ) : (
        x
      ),
    );
}
function Source({ frame, p }: { frame: Frame; p: Problem }) {
  const source = java["./java/" + p.file],
    code = cleanCode(source);
  const [status, setStatus] = useState("Copy code");
  const container = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const area = container.current!,
      active = area.querySelector<HTMLElement>(".hit");
    if (active) area.scrollTop = active.offsetTop - area.clientHeight * 0.35;
  }, [frame]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(source);
      setStatus("Copied");
    } catch {
      setStatus("Copy failed");
    }
    setTimeout(() => setStatus("Copy code"), 1800);
  }
  return (
    <section className="card source">
      <header>
        <h2>
          <Code2 />
          Solution code
        </h2>
        <div className="code-buttons">
          <span>Java</span>
          <span className="separator" />
          {status !== "Copy code" && <small>{status}</small>}
          <Button label={status} onClick={copy}>
            {status === "Copied" ? <Check /> : <Copy />}
          </Button>
          <a
            className="icon"
            title="View Java on GitHub"
            aria-label="View Java on GitHub"
            href={sourceFor(p)}
            target="_blank"
            rel="noreferrer"
          >
            <ExternalLink />
          </a>
        </div>
      </header>
      <div className="code" ref={container} tabIndex={0}>
        <pre>
          {code.split("\n").map((line, i) => (
            <div
              key={i}
              className={frame.lines.some((s) => line.includes(s)) ? "hit" : ""}
            >
              <span className="line-number">{i + 1}</span>
              {highlight(line)}
            </div>
          ))}
        </pre>
      </div>
    </section>
  );
}
function Explanation({
  frame,
  index,
  p,
}: {
  frame: Frame;
  index: number;
  p: Problem;
}) {
  const [approach, setApproach] = useState(false);
  return (
    <section className="card explanation">
      <header>
        <h2>
          <Lightbulb />
          {approach ? "Approach" : "Step explanation"}
        </h2>
        <button className="text-action" onClick={() => setApproach(!approach)}>
          {approach ? "Step details" : "Approach"} <ArrowRight size={14} />
        </button>
      </header>
      <div className="detail" aria-live="polite">
        {approach ? (
          <>
            <h3>{p.topic}</h3>
            <p>{p.approach}</p>
          </>
        ) : (
          <>
            <h3>
              <span className="step-number">{index + 1}</span>
              {frame.title}
            </h3>
            <p>{frame.text}</p>
            <div className="variables">
              {Object.entries(frame.vars).map(([key, v]) => (
                <code
                  key={key}
                  className={
                    key === "return"
                      ? "green"
                      : key === "left"
                        ? "teal"
                        : key === "right"
                          ? "orange"
                          : "blue"
                  }
                >
                  {key} <span>{key === "return" ? "" : "="}</span>{" "}
                  <b>{String(v)}</b>
                </code>
              ))}
            </div>
          </>
        )}
      </div>
      <div className="complexity">
        <span>
          <Clock3 />
          Time <b>O({p.time})</b>
        </span>
        <span>
          <Database />
          Space <b>O({p.space})</b>
        </span>
      </div>
    </section>
  );
}
function Visualizer({
  p,
  saved,
  toggle,
}: {
  p: Problem;
  saved: boolean;
  toggle: () => void;
}) {
  const [input, setInput] = useState(p.examples[0]),
    [custom, setCustom] = useState<string[]>();
  const frames = useMemo(() => trace(p, input), [p, input]);
  const [index, setIndex] = useState(0),
    [playing, setPlaying] = useState(false),
    [speed, setSpeed] = useState("1×");
  const [editor, setEditor] = useState(false),
    [full, setFull] = useState(false);
  const frame = frames[index],
    last = frames.length - 1;
  const examples = p.examples.map((_, i) => "Example " + (i + 1));
  const example = examples[p.examples.indexOf(input)] ?? "Custom";
  const seek = (i: number) => {
    setPlaying(false);
    setIndex(Math.min(last, Math.max(i, 0)));
  };
  const run = () => {
    if (index === last) setIndex(0);
    setPlaying(!playing);
  };
  function choose(data: string[]) {
    seek(0);
    setInput(data);
    setEditor(false);
  }
  useEffect(() => {
    if (!playing) return;
    if (index >= last) {
      setPlaying(false);
      return;
    }
    const id = setTimeout(
      () => setIndex((i) => i + 1),
      2400 / parseFloat(speed),
    );
    return () => clearTimeout(id);
  }, [index, playing, speed, last]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        editor ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        (e.target as HTMLElement).matches("input, select, textarea")
      )
        return;
      if (e.key === "Escape") setFull(false);
      if (e.key === "ArrowRight") {
        e.preventDefault();
        seek(index + 1);
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        seek(index - 1);
      }
      if (
        e.code === "Space" &&
        !(e.target as HTMLElement).closest("button,a")
      ) {
        e.preventDefault();
        run();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  return (
    <main className={"workspace " + (full ? "expanded" : "")}>
      <div className="intro">
        <div className="intro-text">
          <div className="title-row">
            <h1>
              {p.id}. {p.name}
            </h1>
            <Difficulty p={p} />
            <span className="tag">{p.topic}</span>
          </div>
          <p>{p.description}</p>
        </div>
        <div className="intro-actions">
          <Save saved={saved} onClick={toggle} />
          <a
            className="outline"
            href={urlFor(p)}
            rel="noreferrer"
            target="_blank"
            aria-label="Open on LeetCode"
          >
            <span>LeetCode</span>
            <ArrowUpRight size={16} />
          </a>
        </div>
      </div>
      <section className="card visualization">
        <header>
          <h2>
            <ChartNoAxesColumn strokeWidth={2.6} />
            Visualization
          </h2>
          <div className="tools">
            <Dropdown
              label="Example"
              value={example}
              options={custom ? [...examples, "Custom"] : examples}
              change={(name) =>
                choose(
                  name === "Custom"
                    ? custom!
                    : p.examples[examples.indexOf(name)],
                )
              }
            />
            <button
              className="outline edit"
              aria-label="Edit input"
              onClick={() => {
                setPlaying(false);
                setEditor(true);
              }}
            >
              <Pencil size={14} />
              <span>Edit input</span>
            </button>
            <span className="separator" />
            <Button
              label={full ? "Exit expanded view" : "Expand visualization"}
              onClick={() => setFull(!full)}
            >
              {full ? <Minimize /> : <Maximize />}
            </Button>
          </div>
        </header>
        <Diagram frame={frame} p={p} input={input} />
        <div className="playback">
          <div className="player">
            <Button label="Restart" onClick={() => seek(0)}>
              <RotateCcw />
            </Button>
            <Button
              disabled={!index}
              label="Previous step"
              onClick={() => seek(index - 1)}
            >
              <SkipBack fill="currentColor" />
            </Button>
            <button className="primary play" onClick={run}>
              {playing ? <Pause /> : index === last ? <RotateCcw /> : <Play />}
              <span>
                {playing ? "Pause" : index === last ? "Replay" : "Play"}
              </span>
            </button>
            <Button
              disabled={index === last}
              label="Next step"
              onClick={() => seek(index + 1)}
            >
              <SkipForward fill="currentColor" />
            </Button>
          </div>
          <div className="progress">
            <input
              aria-label="Step"
              type="range"
              min="1"
              max={last + 1}
              value={index + 1}
              onChange={(e) => seek(+e.target.value - 1)}
              style={
                {
                  "--fill": (last ? (index / last) * 100 : 100) + "%",
                } as CSSProperties
              }
            />
            <span>
              Step <b>{index + 1}</b> of {last + 1}
            </span>
          </div>
          <Dropdown
            label="Speed"
            value={speed}
            options={["0.5×", "1×", "1.5×", "2×", "3×"]}
            change={setSpeed}
          />
        </div>
      </section>
      <div className="below">
        <Explanation frame={frame} index={index} p={p} />
        <Source frame={frame} p={p} />
      </div>
      {editor && (
        <Editor
          p={p}
          input={input}
          close={() => setEditor(false)}
          apply={(data) => {
            setCustom(data);
            choose(data);
          }}
        />
      )}
    </main>
  );
}
function App() {
  const [route, setRoute] = useState(location.hash.slice(1)),
    [query, setQuery] = useState(""),
    [drawer, setDrawer] = useState(false);
  const [saved, setSaved] = useState(readSaved);
  const [last, setLast] = useState(35);
  const library = route === "library" || route === "saved";
  const p = problems.find((x) => String(x.id) === route) ?? problems[0];
  useEffect(() => {
    const change = () => {
      setRoute(location.hash.slice(1));
      setDrawer(false);
      setQuery("");
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  useEffect(() => {
    if (!library) setLast(p.id);
    document.title =
      (library ? (route === "saved" ? "Saved" : "Problem library") : p.name) +
      " · AlgoVisualize";
  }, [p, library, route]);
  useEffect(() => {
    const shortcut = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawer(false);
      if (
        e.key === "/" &&
        !(e.target as HTMLElement).matches("input,select,textarea") &&
        !document.querySelector("dialog[open]")
      ) {
        e.preventDefault();
        if (!library && window.innerWidth <= 960) setDrawer(true);
        requestAnimationFrame(() =>
          document.querySelector<HTMLInputElement>(".search input")?.focus(),
        );
      }
    };
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, [library]);
  function toggle(id: number) {
    const updated = saved.includes(id)
      ? saved.filter((x) => x !== id)
      : [...saved, id];
    setSaved(updated);
    writePref(savedKey, JSON.stringify(updated));
  }
  return (
    <>
      <div className="topbar">
        {!library && (
          <Button
            label="Browse topics"
            className="mobile"
            onClick={() => setDrawer(true)}
          >
            <Menu />
          </Button>
        )}
        <a className="brand" href="#35">
          <img src="/algovisualize.svg" alt="" />
          <span>
            Algo<span className="brand-accent">Visualize</span>
          </span>
        </a>
        <nav>
          <a className={!library ? "active" : ""} href={"#" + last}>
            <PanelsTopLeft />
            Visualizer
          </a>
          <a className={route === "library" ? "active" : ""} href="#library">
            <BookOpen />
            <span>Problem </span>Library
          </a>
          <a className={route === "saved" ? "active" : ""} href="#saved">
            <Bookmark />
            Saved{saved.length > 0 && <small>{saved.length}</small>}
          </a>
        </nav>
        <div className="utilities">
          <a
            href="https://github.com/Sagarsen2003/AlgoVisualize"
            target="_blank"
            rel="noreferrer"
            aria-label="GitHub repository"
          >
            <Github size={19} />
            <span>GitHub</span>
            <ArrowUpRight size={14} />
          </a>
        </div>
      </div>
      {library ? (
        <Library
          key={route}
          saved={saved}
          onlySaved={route === "saved"}
          toggle={toggle}
        />
      ) : (
        <>
          {drawer && (
            <button
              className="backdrop"
              aria-label="Close sidebar"
              onClick={() => setDrawer(false)}
            />
          )}
          <aside className={drawer ? "open" : ""}>
            <Explorer
              current={p}
              query={query}
              setQuery={setQuery}
              close={() => setDrawer(false)}
            />
          </aside>
          <Visualizer
            key={p.id}
            p={p}
            saved={saved.includes(p.id)}
            toggle={() => toggle(p.id)}
          />
        </>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
