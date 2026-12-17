import { evento } from "./sitio.js";
import { contexto, enlace, borrador } from "./mensajes.js";

const $ = (id) => document.getElementById(id);
const temas = $("tema"),
  tipos = $("tipo"),
  publicos = $("publico");
const selected = (el) => el.selectedOptions[0];
const keys = (sel) => Array.from(sel.options, (row) => row.value);
const lists = {
  tema: keys(temas),
  tipo: keys(tipos),
  publico: keys(publicos),
  origen: $("consulta").dataset.origenes.split(" "),
};
const source = contexto(location.search, lists);
temas.value = source.tema;
tipos.value =
  source.tipo === "orientacion" ? selected(temas).dataset.tipo : source.tipo;
publicos.value =
  source.publico === "orientacion"
    ? selected(temas).dataset.publico
    : source.publico;
const channels = [...document.querySelectorAll("[data-channel]")];
const destinos = channels.map((a) => a.href);
const message = $("mensaje");
const horarios = $("turnos");
const sinHorario = horarios.querySelector('input[value=""]');
const tarifa = horarios.querySelector(".fee-amount").textContent;
const duracion = $("duracion").textContent;
const status = $("estado");
const editor = document.querySelector(".changed");
const next = () => ({
  tema: temas.value,
  publico: publicos.value,
  origen: source.origen,
});
const sharePanel = $("compartir-panel");
let edited = false;
function modified() {
  editor.hidden = !edited;
  sharePanel.hidden = !edited || typeof navigator.share !== "function";
  $("copiar").disabled = !message.value.trim();
  $("compartir").disabled = !message.value.trim();
}
function refresh() {
  status.textContent = "";
  const topic = selected(temas);
  const group = publicos.value === "empresa" || tipos.value === "capacitacion";
  // La tarifa se aplica a una sola asesoría, nunca a un taller ni a un equipo.
  const individual =
    !group && tipos.value !== "taller" && Boolean(topic.dataset.sesion);
  horarios.hidden = !individual;
  if (!individual) sinHorario.checked = true;
  const elegido = horarios.querySelector("input:checked") || sinHorario;
  const turno = elegido.value;
  const flexible = elegido.hasAttribute("data-flexible");
  $("alcance").hidden = !(
    tipos.value === "proyecto" || topic.dataset.sesion === "revisar"
  );
  $("elegir-franja").hidden = individual;
  $("elegir-modalidad").hidden = individual;
  $("grupo").hidden = !group;
  $("ejemplo").textContent = topic.dataset.ejemplo;
  const number = $("cantidad");
  const valid =
    !group ||
    (number.validity.valid &&
      (!number.value ||
        (Number.isSafeInteger(number.valueAsNumber) &&
          number.valueAsNumber > 0)));
  number.setAttribute("aria-invalid", String(!valid));
  $("aviso-cantidad").textContent = valid
    ? ""
    : "Indica un número entero positivo o deja la cantidad en blanco. El valor inválido se omite del mensaje.";
  const kind = selected(tipos).textContent,
    who = selected(publicos).textContent;
  // Se puede pedir otro formato para el mismo tema sin contradecir el saludo.
  const greeting =
    temas.value === "orientacion" && tipos.value === "asesoria" && individual
      ? "¿Podemos revisar mi objetivo y confirmar un horario?"
      : tipos.value === topic.dataset.tipo &&
          (!group || topic.dataset.tipo === "capacitacion")
        ? topic.dataset.saludo
        : "Me interesa la opción «" +
          kind +
          "» para trabajar en " +
          topic.textContent +
          ". ¿Podemos definir el alcance?";
  if (!edited)
    message.value = borrador({
      saludo: greeting,
      publico: publicos.value === "orientacion" ? "" : who,
      tipo:
        tipos.value === "orientacion" ||
        (individual && tipos.value === "asesoria")
          ? ""
          : kind,
      objetivo: $("objetivo").value.trim(),
      equipo: group,
      cantidad: valid ? number.value : "",
      empresa: $("empresa").value.trim(),
      nivel: $("nivel").value,
      modalidad: individual ? "" : $("modalidad").value,
      franja: individual ? "" : $("franja").value,
      sesion:
        individual && (turno || tipos.value !== "orientacion")
          ? { turno, flexible, duracion, tarifa }
          : null,
    });
  channels.forEach((a, i) => {
    a.href = enlace(
      a.dataset.channel,
      destinos[i],
      topic.textContent,
      kind,
      who,
    );
  });
  modified();
}
function track() {
  evento("solicitud_iniciada", next());
}
const panel = document.querySelector(".form-panel");
panel.addEventListener("input", (e) => {
  if (
    e.target.name === "turno" &&
    e.target.value &&
    tipos.value === "orientacion"
  ) {
    tipos.value = "asesoria";
  } else if (e.target === temas) {
    const topic = selected(temas);
    if (topic.dataset.tipo === "capacitacion") {
      publicos.value = "empresa";
      tipos.value = "capacitacion";
    } else if (publicos.value !== "empresa") {
      if (publicos.value === "orientacion")
        publicos.value = topic.dataset.publico;
      tipos.value = topic.dataset.tipo;
    }
  } else if (e.target === publicos) {
    if (publicos.value === "empresa") {
      tipos.value = "capacitacion";
      if (temas.value === "orientacion") temas.value = "equipos";
    } else if (tipos.value === "capacitacion") {
      if (selected(temas).dataset.tipo === "capacitacion")
        temas.value = "orientacion";
      tipos.value = selected(temas).dataset.tipo;
    }
  } else if (e.target === tipos && tipos.value === "capacitacion")
    publicos.value = "empresa";
  track();
  refresh();
});
message.addEventListener("input", () => {
  edited = true;
  track();
  status.textContent = "";
  modified();
});
$("recrear").addEventListener("click", () => {
  edited = false;
  refresh();
  message.focus();
  status.textContent = "Borrador actualizado con las opciones actuales.";
});
$("copiar").addEventListener("click", async () => {
  track();
  const value = message.value;
  const btn = $("copiar");
  btn.setAttribute("aria-busy", "true");
  try {
    await navigator.clipboard.writeText(value);
    status.textContent =
      "Mensaje copiado. Abre un canal y pégalo cuando quieras. Aún no se ha enviado.";
  } catch {
    message.focus();
    message.select();
    status.textContent =
      "No se pudo copiar automáticamente. El texto está seleccionado. Usa Ctrl+C, ⌘C o la opción Copiar del dispositivo.";
  } finally {
    btn.removeAttribute("aria-busy");
  }
});
channels.forEach((a) =>
  a.addEventListener("click", () => {
    track();
    evento("contacto_abierto", next());
    status.textContent =
      "Pega el texto en la aplicación y revísalo antes de enviarlo. Aquí no podemos comprobar su recepción.";
  }),
);
$("compartir").addEventListener("click", async () => {
  try {
    await navigator.share({ text: message.value });
    status.textContent =
      "El borrador sigue disponible. Confirma el envío en la aplicación elegida.";
  } catch (error) {
    status.textContent =
      error.name === "AbortError"
        ? "Se canceló la acción. Tu borrador se conserva."
        : "No se pudo abrir el menú para compartir. Puedes copiar el mensaje.";
  }
});
refresh();
panel.hidden = false;
$("preview").hidden = false;
$("copiar").hidden = false;
