import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { layers } from "../src/assets";

const text = (name: string) => readFileSync(`dist/${name}`, "utf8");
const images = layers.map((name) => {
  const png = readFileSync(`dist/art/${name}.png`).toString("base64");
  return `<script type="application/octet-stream" id="embedded-${name}">data:image/png;base64,${png}</script>`;
});
const html = text("index.html")
  .replace("<body>", () => `<body>${images.join("")}`)
  .replace(
    /<script [^>]+src="\.\/(assets\/[^"]+\.js)"[^>]*><\/script>/g,
    (_, src) => `<script type="module">${text(src).replace(/<\/script/gi, "<\\/script")}</script>`,
  )
  .replace(
    /<link [^>]+href="\.\/(assets\/[^"]+\.css)"[^>]*>/g,
    (_, href) => `<style>${text(href)}</style>`,
  );
if (
  html.includes("./assets/") ||
  !html.includes("<style>") ||
  !html.includes('<script type="module">') ||
  !images.every((img) => html.includes(img))
)
  throw Error("The offline file is missing assets.");
mkdirSync("release", { recursive: true });
writeFileSync("release/Borrowed Shapes.html", html);
