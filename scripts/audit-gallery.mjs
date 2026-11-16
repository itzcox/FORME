import { readdir, writeFile } from "node:fs/promises";
const directory = "shots/audit";
const files = (await readdir(directory))
  .filter((f) => f.endsWith(".png"))
  .sort();
const escape = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
await writeFile(
  `${directory}/index.html`,
  `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>FORME. audit screenshots</title><style>body{background:#f8f7f4;color:#1c1d1b;font:16px system-ui;margin:32px}h1{font-size:32px}p{max-width:70ch}nav{display:flex;gap:16px;margin:24px 0}button{font:inherit;padding:12px;background:#e8e6e0;border:1px solid #dcdad4;cursor:pointer}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:24px}article{border:1px solid #dcdad4;padding:16px}img{width:100%;height:420px;object-fit:contain;object-position:top;background:#e8e6e0}a{color:inherit}h2{font-size:14px;overflow-wrap:anywhere}</style><h1>FORME. audit screenshots</h1><p>Desktop, tablet and mobile captures from the local audit. Admin captures show the protected state: business records could not be inspected without configured sign-in and a database. “Photo unavailable” records an upstream image failure rather than a substituted product photograph.</p><nav aria-label="Screenshot device"><button data-device="all">All</button><button data-device="desktop">Desktop</button><button data-device="tablet">Tablet</button><button data-device="mobile">Mobile</button></nav><main>${files.map((file) => `<article data-device="${file.split("-")[0]}"><h2>${escape(file.replace(".png", ""))}</h2><a href="${escape(file)}"><img loading="lazy" src="${escape(file)}" alt="${escape(file.replaceAll("-", " "))}">Open full screenshot</a></article>`).join("")}</main><script>for(const button of document.querySelectorAll('button'))button.onclick=()=>{for(const card of document.querySelectorAll('article'))card.hidden=button.dataset.device!=='all'&&card.dataset.device!==button.dataset.device;};</script></html>`,
);
console.log(`Saved gallery with ${files.length} screenshots`);
