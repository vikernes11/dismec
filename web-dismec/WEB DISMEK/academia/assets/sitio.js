// Módulo local. La medición es efímera, optativa y no realiza peticiones.
const root = document.documentElement;
const allowedEvents = new Set([
  "academia_entrada",
  "clase_iniciada",
  "clase_completada",
  "solicitud_iniciada",
  "contacto_abierto",
]);
const seen = new Set();
const registro = [];
const test = root.dataset.medicion === "ensayo";
if (test)
  Object.defineProperty(window, "eventosAcademia", {
    get: () => registro.map((r) => ({ ...r })),
  });
export function evento(nombre, values = {}) {
  if (!test || seen.has(nombre) || !allowedEvents.has(nombre)) return;
  const fila = { nombre };
  for (const key of ["publico", "tema", "origen"]) {
    const value = values[key];
    if (typeof value === "string" && /^[a-z0-9-]{1,40}$/.test(value))
      fila[key] = value;
  }
  seen.add(nombre);
  registro.push(Object.freeze(fila));
}
evento("academia_entrada");
const trigger = document.querySelector('[aria-controls="nav-principal"]');
const nav = document.getElementById("nav-principal");
const mobile = window.matchMedia("(max-width: 1080px)");
function setOpen(open, moveFocus = false) {
  trigger.setAttribute("aria-expanded", String(open));
  trigger.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
  nav.hidden = mobile.matches && !open;
  if (moveFocus) (open ? nav.querySelector("a") : trigger).focus();
}
function adapt() {
  const hadFocus = nav.contains(document.activeElement);
  trigger.hidden = !mobile.matches;
  setOpen(false, hadFocus && mobile.matches);
}
mobile.addEventListener("change", adapt);
trigger.addEventListener("click", () => setOpen(nav.hidden, true));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && mobile.matches && !nav.hidden) {
    e.preventDefault();
    setOpen(false, true);
  }
});
for (const name of ["click", "focusin"]) {
  document.addEventListener(name, (e) => {
    if (
      mobile.matches &&
      !nav.hidden &&
      !trigger.contains(e.target) &&
      !nav.contains(e.target)
    )
      setOpen(false);
  });
}
nav.addEventListener("click", (event) => {
  if (event.target.closest("a") && mobile.matches) setOpen(false);
});
window.addEventListener("pageshow", adapt);
adapt();
document.querySelectorAll("[data-print]").forEach((el) => {
  el.hidden = false;
  el.addEventListener("click", () => window.print());
});
