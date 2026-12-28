// Bundle Vite's static output into a single offline file. No runtime downloads.
import { readFileSync, writeFileSync } from "node:fs";

const read = (path) => readFileSync(path, "utf8");
const data = (file, mime) =>
  "data:" + mime + ";base64," + readFileSync("dist" + file).toString("base64");
const index = read("dist/index.html");
const js = index.match(/<script [^>]*src="([^"]+)"><\/script>/);
const css = index.match(/<link rel="stylesheet" [^>]*href="([^"]+)">/);
const logo = data("/algovisualize.svg", "image/svg+xml");
const script = read("dist" + js[1])
  .replaceAll("/algovisualize.svg", logo)
  .replace(/<\/script/gi, "<\\/script");
const styles = read("dist" + css[1]).replace(
  /url\((\/assets\/[^)]+\.woff2)\)/g,
  (_, file) => "url(" + data(file, "font/woff2") + ")",
);
const licenses = [
  "react",
  "react-dom",
  "scheduler",
  "lucide-react",
  "@fontsource-variable/inter",
]
  .map((name) => name + "\n" + read("node_modules/" + name + "/LICENSE"))
  .join("\n\n");
writeFileSync("dist/NOTICE.txt", licenses);
const html = index
  .replace(js[0], "")
  .replace(css[0], () => "<style>" + styles + "</style>")
  .replace("/algovisualize.svg", logo)
  .replace(
    "</body>",
    () => '<script type="module">' + script + "</script>\n</body>",
  );
writeFileSync(
  "AlgoVisualize.html",
  html + "\n<!--\n" + licenses.replaceAll("--", "—") + "\n-->\n",
);
