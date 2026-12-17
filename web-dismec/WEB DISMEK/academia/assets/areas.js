// La búsqueda y los ejercicios se resuelven en el navegador sin enviar ni guardar respuestas.
const normalizar = (texto) =>
  texto
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9+]+/g, " ")
    .trim();
function palabras(texto) {
  // El nombre normalizado conserva términos breves como IA, AC, P&ID y C++.
  const base = normalizar(texto);
  return new Set([...base.split(" "), base.replaceAll(" ", "")]);
}
function coincide(indice, partes) {
  return partes.every((p) => indice.some((w) => w.startsWith(p)));
}

function iniciarDirectorio(root) {
  const campo = root.querySelector("#buscar-temas");
  const limpiar = root.querySelector(".reset-search");
  const estado = root.querySelector(".result-count");
  const base = root.querySelector(".directory-default");
  const panel = root.querySelector("#resultados");
  const grupos = panel.querySelector(".match-groups");
  const vacio = panel.querySelector(".no-results");
  const original = root.querySelector("#indice-temas").content;
  const sugerencias = root.querySelectorAll(".area-suggestions button");
  const bloques = Array.from(
    original.querySelectorAll(".result-group"),
    (section) => {
      const corto = root.querySelector(
        '[data-area-link="' + section.dataset.area + '"] strong',
      );
      const area = [
        ...palabras(section.querySelector("h3").textContent),
        ...palabras(corto.textContent),
      ];
      const temas = Array.from(section.querySelectorAll("li"), (li) => {
        const propias = [
          ...palabras(li.querySelector("span").textContent),
          ...palabras(li.dataset.alias || ""),
        ];
        return {
          li,
          propias,
          grupo: [...propias, ...palabras(li.dataset.group)],
        };
      });
      return { section, area, temas };
    },
  );
  function buscar() {
    const cadena = normalizar(campo.value);
    for (const boton of sugerencias)
      boton.setAttribute(
        "aria-pressed",
        String(normalizar(boton.textContent) === cadena),
      );
    limpiar.hidden = !campo.value;
    const activo = Boolean(cadena);
    panel.hidden = !activo;
    base.hidden = activo;
    grupos.replaceChildren();
    estado.textContent = "";
    if (!activo) return;
    const partes = cadena
      .split(" ")
      .filter((p) => !["de", "la", "del", "y", "en", "para"].includes(p));
    if (!partes.length) partes.push(cadena);
    const coincidencias = bloques.map((bloque) => ({
      ...bloque,
      porNombre: coincide(bloque.area, partes),
      directas: bloque.temas.filter((t) => coincide(t.propias, partes)),
    }));
    // Si hay una materia específica, evita incluir todos los programas de
    // una familia por una coincidencia genérica como «cálculo».
    const hayMateria = coincidencias.some((b) => b.directas.length);
    coincidencias.sort((a, b) => Number(b.porNombre) - Number(a.porNombre));
    let total = 0;
    for (const { section, area, temas, porNombre, directas } of coincidencias) {
      const lista = [...directas];
      if (
        !hayMateria ||
        partes.length > 1 ||
        section.dataset.area === "apoyo-academico"
      ) {
        for (const tema of temas) {
          if (!directas.includes(tema) && coincide(tema.grupo, partes))
            lista.push(tema);
        }
      }
      if (!lista.length && !porNombre && partes.length > 1) {
        for (const tema of temas) {
          if (coincide([...tema.grupo, ...area], partes)) lista.push(tema);
        }
      }
      if (!lista.length && !porNombre) continue;
      const salida = section.cloneNode(false);
      salida.append(section.querySelector("h3").cloneNode(true));
      if (!lista.length) {
        const nota = document.createElement("p");
        nota.textContent = temas.length + " temas y un ejercicio con solución";
        salida.append(nota);
      } else {
        const enlaces = document.createElement("ul");
        for (const { li } of lista) enlaces.append(li.cloneNode(true));
        salida.append(enlaces);
      }
      total++;
      grupos.append(salida);
    }
    vacio.hidden = total > 0;
    estado.textContent =
      total === 0
        ? "No encontramos ese tema."
        : total === 1
          ? "Coincidencias en un área"
          : "Coincidencias en " + total + " áreas";
  }
  function poner(valor) {
    campo.value = valor;
    buscar();
    if (!valor) campo.focus({ preventScroll: true });
  }
  campo.addEventListener("input", buscar);
  campo.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !panel.hidden && !e.isComposing) {
      e.preventDefault();
      const primero = panel.querySelector(".result-group");
      (
        primero?.querySelector("li a") ??
        primero?.querySelector("h3 a") ??
        vacio.querySelector("a")
      ).focus();
    }
    if (e.key === "Escape" && campo.value) {
      e.preventDefault();
      poner("");
    }
  });
  limpiar.addEventListener("click", () => poner(""));
  for (const boton of sugerencias) {
    boton.addEventListener("click", () =>
      poner(
        boton.getAttribute("aria-pressed") === "true" ? "" : boton.textContent,
      ),
    );
  }
  root.querySelector(".area-filter").hidden = false;
  root.querySelector(".area-suggestions").hidden = false;
  window.addEventListener("pageshow", buscar);
  buscar();
}

function iniciarEjercicio(root) {
  const botones = Array.from(root.querySelectorAll(".mini-choices button"));
  const aviso = root.querySelector(".mini-feedback");
  const solucion = root.querySelector("details");
  const correcta = Number(root.dataset.correcta);
  botones.forEach((boton, i) =>
    boton.addEventListener("click", () => {
      botones.forEach((b) =>
        b.setAttribute("aria-pressed", String(b === boton)),
      );
      const acierto = i === correcta;
      aviso.textContent = acierto
        ? "¡Correcto! Comprueba el razonamiento."
        : boton.dataset.pista;
      aviso.classList.toggle("retry", !acierto);
      solucion.open = acierto;
    }),
  );
  root.querySelector(".mini-choices").hidden = false;
}
const directorio = document.querySelector("#areas");
if (directorio) iniciarDirectorio(directorio);
const ejercicio = document.querySelector(".mini-exercise");
if (ejercicio) iniciarEjercicio(ejercicio);
