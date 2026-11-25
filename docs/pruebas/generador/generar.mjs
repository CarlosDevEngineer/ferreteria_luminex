import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { modulos, proyecto } from "./datos.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DIR_HTML = resolve(__dirname, "html");
const DIR_PNG = resolve(__dirname, "../imagenes");

const CHROME = process.env.CHROME_PATH || "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe";

const ANCHO = 1500;
const ESCALA = 2;
const ALTO_MAX = 6000;

const esc = (s) =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

const lista = (items) => `<ol class="lst">${items.map((i) => `<li>${i}</li>`).join("")}</ol>`;

function fila(etiqueta, contenido, clase = "") {
  return `<tr class="${clase}"><th scope="row">${etiqueta}</th><td>${contenido}</td></tr>`;
}

function fichaBlanca(c) {
  return `
  <section class="card">
    <div class="card-head"><span class="badge badge-white">PRUEBA DE CAJA BLANCA</span><span class="card-id">${esc(c.id)}</span></div>
    <table class="tb">
      <colgroup><col class="c1" /><col class="c2" /></colgroup>
      <tbody>
        ${fila("ID de prueba", `<b>${esc(c.id)}</b>`)}
        ${fila("Funcionalidad evaluada", esc(c.funcionalidad))}
        ${fila("Archivo o función<br>analizada", `<code>${c.archivo}</code>`)}
        ${fila("Datos de entrada", lista(c.entrada))}
        ${fila("Condiciones evaluadas", lista(c.condiciones))}
        ${fila("Caminos de ejecución", lista(c.caminos))}
        ${fila("Resultado esperado", esc(c.esperado))}
        ${fila("Resultado obtenido", esc(c.obtenido))}
        ${fila("Estado", `<span class="estado ok">${esc(c.estado)}</span>`, "row-estado")}
      </tbody>
    </table>
    <div class="card-foot">Evidencia: ${esc(c.evidencia)}</div>
  </section>`;
}

function fichaNegra(c) {
  return `
  <section class="card">
    <div class="card-head"><span class="badge badge-white">PRUEBA DE CAJA NEGRA</span><span class="card-id">${esc(c.id)}</span></div>
    <table class="tb">
      <colgroup><col class="c1" /><col class="c2" /></colgroup>
      <tbody>
        ${fila("ID de prueba", `<b>${esc(c.id)}</b>`)}
        ${fila("Funcionalidad evaluada", esc(c.funcionalidad))}
        ${fila("Precondiciones", lista(c.precondiciones))}
        ${fila("Datos de entrada", lista(c.entrada))}
        ${fila("Resultado esperado", esc(c.esperado))}
        ${fila("Resultado obtenido", esc(c.obtenido))}
        ${fila("Estado", `<span class="estado ok">${esc(c.estado)}</span>`, "row-estado")}
      </tbody>
    </table>
    <div class="card-foot">Evidencia: ${esc(c.evidencia)}</div>
  </section>`;
}

function html(mod) {
  const blanca = mod.casos.find((c) => c.tipo === "blanca");
  const negra = mod.casos.find((c) => c.tipo === "negra");

  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><title>${esc(mod.nombre)}</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  html,body{background:#fff;color:#000}
  body{width:${ANCHO}px;font-family:"Segoe UI","Segoe UI Semibold",Arial,Helvetica,sans-serif;
       font-size:15.5px;line-height:1.5;-webkit-font-smoothing:antialiased;padding:44px 52px 34px}
  .topbar{border-bottom:3.5px solid #000;padding-bottom:12px;margin-bottom:22px;
          display:flex;justify-content:space-between;align-items:flex-end;gap:20px}
  .topbar .lft{font-size:15px;letter-spacing:.16em;font-weight:700;text-transform:uppercase}
  .topbar .rgt{font-size:12.5px;letter-spacing:.1em;text-transform:uppercase;color:#333;text-align:right}
  h1.titulo{font-size:44px;font-weight:800;letter-spacing:.035em;line-height:1.08;margin:6px 0 4px}
  .subtitulo{font-size:16.5px;color:#222;margin-bottom:8px}
  .desc{font-size:15px;color:#333;max-width:1150px;margin-bottom:18px;padding-left:13px;border-left:4px solid #000}
  .meta{display:flex;flex-wrap:wrap;gap:0;border:1.5px solid #000;margin-bottom:26px}
  .meta div{flex:1 1 240px;padding:9px 14px;font-size:12.5px;border-right:1.5px solid #000}
  .meta div:last-child{border-right:none}
  .meta span{display:block;letter-spacing:.13em;text-transform:uppercase;font-weight:700;font-size:10.5px;color:#000;margin-bottom:3px}
  .meta em{font-style:normal;color:#222}
  .card{border:2px solid #000;margin-bottom:24px;break-inside:avoid}
  .card-head{display:flex;justify-content:space-between;align-items:center;
             background:#fff;color:#000;padding:9px 15px;border-bottom:2.5px solid #000}
  .badge{font-size:12.5px;font-weight:800;letter-spacing:.15em;padding:3px 11px;border:2px solid #000}
  .badge-white{background:#fff;color:#000}
  .card-id{font-size:13.5px;font-weight:700;letter-spacing:.1em;color:#000;
           font-family:Consolas,"Courier New",monospace}
  table.tb{width:100%;border-collapse:collapse}
  col.c1{width:250px} col.c2{width:auto}
  th[scope=row],td{text-align:left;vertical-align:top;padding:9px 15px;border-top:1px solid #b4b4b4;
                   font-size:14.5px;line-height:1.5}
  .tb tbody tr:first-child th[scope=row],.tb tbody tr:first-child td{border-top:none}
  th[scope=row]{font-weight:700;font-size:13px;letter-spacing:.045em;text-transform:uppercase;
                background:#f0f0f0;border-right:1px solid #b4b4b4;width:250px}
  code{font-family:Consolas,"Courier New",monospace;font-size:12.8px;background:#f4f4f4;
       border:1px solid #dcdcdc;padding:0 3px;word-break:break-word}
  ol.lst{margin:0;padding-left:20px}
  ol.lst li{margin-bottom:4px}
  ol.lst li:last-child{margin-bottom:0}
  ol.lst li::marker{font-weight:700;color:#000}
  tr.row-estado td,tr.row-estado th{background:#f7f7f7}
  .estado{display:inline-block;border:2px solid #000;background:#fff;padding:2px 13px;
          font-weight:800;font-size:12.5px;letter-spacing:.14em}
  .card-foot{border-top:1px solid #b4b4b4;background:#f4f4f4;padding:7px 15px;
             font-size:12px;color:#333;font-family:Consolas,"Courier New",monospace}
  .foot{margin-top:6px;border-top:3.5px solid #000;padding-top:10px;display:flex;
        justify-content:space-between;font-size:12px;letter-spacing:.06em;color:#222;text-transform:uppercase}
</style></head>
<body>
  <div class="topbar">
    <div class="lft">${esc(proyecto.titulo)}</div>
    <div class="rgt">${esc(proyecto.subtitulo)}<br>Imagen ${mod.num} de ${modulos.length}</div>
  </div>

  <h1 class="titulo">MÓDULO: ${esc(mod.nombre)}</h1>
  <div class="subtitulo">Ficha de pruebas de software — Técnicas de caja blanca y caja negra</div>
  <p class="desc">${esc(mod.descripcion)}</p>

  <div class="meta">
    <div><span>Tecnología</span><em>${esc(proyecto.framework)}</em></div>
    <div><span>Ejecución</span><em>${esc(proyecto.ejecucion)}</em></div>
    <div><span>Casos del módulo</span><em>1 caja blanca · 1 caja negra</em></div>
    <div><span>Resultado</span><em>2 / 2 APROBADO</em></div>
  </div>

  ${fichaBlanca(blanca)}
  ${fichaNegra(negra)}

  <div class="foot">
    <div>${esc(proyecto.titulo)} — Módulo ${esc(mod.nombre)}</div>
    <div>${esc(proyecto.fecha)}</div>
  </div>
  <script>document.body.setAttribute("data-h", Math.ceil(document.body.getBoundingClientRect().height));</script>
</body></html>`;
}

function perfilLimpio() {
  const dir = resolve(process.env.TEMP || ".", "opencode", "chrome-pruebas");
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  return dir;
}

function chrome(args) {
  return execFileSync(CHROME, args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 64 * 1024 * 1024 });
}

mkdirSync(DIR_HTML, { recursive: true });
mkdirSync(DIR_PNG, { recursive: true });
const perfil = perfilLimpio();

for (const mod of modulos) {
  const nombre = `${String(mod.num).padStart(2, "0")}-pruebas-modulo-${mod.nombre.toLowerCase()}`;
  const rutaHtml = resolve(DIR_HTML, `${nombre}.html`);
  const rutaPng = resolve(DIR_PNG, `${nombre}.png`);
  writeFileSync(rutaHtml, html(mod), "utf8");

  const base = [
    "--headless=new",
    "--disable-gpu",
    "--no-sandbox",
    "--hide-scrollbars",
    "--disable-extensions",
    "--no-first-run",
    "--no-default-browser-check",
    "--user-data-dir=" + perfil,
    "--force-device-scale-factor=" + ESCALA,
  ];

  // Paso 1: medir la altura real del contenido.
  const dom = chrome([...base, "--window-size=" + ANCHO + "," + ALTO_MAX, "--dump-dom", pathToFileURL(rutaHtml).href]);
  const m = dom.match(/<body[^>]*data-h="(\d+)"/);
  const alto = m ? Number(m[1]) : ALTO_MAX;

  // Paso 2: captura a la altura exacta.
  chrome([...base, "--window-size=" + ANCHO + "," + alto, "--screenshot=" + rutaPng, pathToFileURL(rutaHtml).href]);

  console.log(`OK  ${nombre}.png   ${ANCHO * ESCALA}x${alto * ESCALA} px   (alto CSS ${alto})`);
}
