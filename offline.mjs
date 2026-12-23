import { build } from "esbuild";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
const { outputFiles } = await build({
  stdin: {
    contents: `import {createRoot} from "react-dom/client";import Desk from "./app/desk";createRoot(document.getElementById("desk")).render(<Desk demo={true}/>);`,
    resolveDir: process.cwd(),
    loader: "tsx",
  },
  define: {
    "process.env.NODE_ENV": '"production"',
    "process.env.NEXT_PUBLIC_SUPABASE_URL": "undefined",
    "process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY": "undefined",
  },
  bundle: true,
  minify: true,
  write: false,
  platform: "browser",
  jsx: "automatic",
});
const inlinePng = (path) =>
  "data:image/png;base64," + readFileSync(path).toString("base64");
const script = outputFiles[0].text
  .replaceAll(
    "/tour-pochele-logo.png",
    inlinePng("public/tour-pochele-logo.png"),
  )
  .replace(/<\/script/gi, "<\\/script");
const dir = ".next/static/css/";
const style = readdirSync(dir)
  .filter((f) => f.endsWith(".css"))
  .sort()
  .map((f) => readFileSync(dir + f, "utf8"))
  .join("\n")
  .replace(
    /url\(\/?_next\/static\/media\/([\w.-]+\.woff2)\)/g,
    (_, f) =>
      "url(data:font/woff2;base64," +
      readFileSync(".next/static/media/" + f).toString("base64") +
      ")",
  );
if (!style || style.includes("/_next/"))
  throw Error("Run npm run build before exporting");
writeFileSync(
  "Tourpochele-demo.html",
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; font-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; form-action 'none'; base-uri 'none'"><link rel="icon" href="${inlinePng("app/icon.png")}"><title>Tourpochele · Offline demo</title><style>${style}</style></head><body><div id="desk"></div><noscript>Open this demo in a browser with JavaScript enabled.</noscript><script>${script}</script></body></html>`,
);
