import {
  readFileSync as read,
  writeFileSync as write,
  readdirSync,
} from "node:fs";
const file = (p) => read(p, "utf8");
let code = ["engine", "storage", "feedback", "locale", "reels", "app"]
  .map((k) =>
    file(k + ".mjs")
      .replace(/^import [^;]*?from ["'][^"']+["'];?/gm, "")
      .replace(/export /g, ""),
  )
  .join("\n");
let assets = Object.fromEntries(
  readdirSync("a")
    .filter((x) => x.endsWith(".woff2") || /^(?:[0-6]|12|13|14|17)\.webp$/.test(x))
    .map((x) => [
      "a/" + x,
      "data:" +
        (x.endsWith("woff2") ? "font/woff2" : "image/webp") +
        ";base64," +
        read("a/" + x).toString("base64"),
    ]),
);
let html = file("index.html")
  .replace(
    /<link[^>]*stylesheet[^>]*>/,
    "<style>" + file("style.css") + "</style>",
  )
  .replace(/a\/[\w.-]+\.(?:webp|woff2)/g, (m) => assets[m]);
code = code
  .replace(
    /const asset =?[^;]+;|const asset=[^\n]+/,
    'const asset=i=>assets["a/"+i+".webp"];',
  )
  .replace(/["']a\/17.webp["']/g, 'assets["a/17.webp"]');
write(
  "../SpinSquare.html",
  html.replace(
    /<script[^>]*><\/script>/,
    () =>
      '<script type="module">const assets=' +
      JSON.stringify(assets) +
      ";\n" +
      code +
      "</script>",
  ),
);
