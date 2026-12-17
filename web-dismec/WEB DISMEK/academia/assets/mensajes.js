// Las opciones se leen del catálogo renderizado. El texto de la URL jamás se reutiliza
// como saludo, destino, contenido del DOM o dimensión de medición.
export function contexto(search, listas) {
  const query = new URLSearchParams(search);
  const result = {
    tema: "orientacion",
    publico: "orientacion",
    tipo: "orientacion",
    origen: "directo",
  };
  const selected = {};
  for (const key of Object.keys(result)) {
    const values = query.getAll(key);
    if (!values.length) continue;
    if (values.length !== 1 || !listas[key].includes(values[0])) return result;
    selected[key] = values[0];
  }
  return { ...result, ...selected };
}
export function enlace(canal, base, tema, tipo, publico) {
  const saludo =
    "Hola, Academia DISMEK. " +
    [tipo, tema, publico].filter(Boolean).join(" · ") +
    ".";
  if (canal === "whatsapp") {
    const url = new URL(base);
    if (
      url.origin !== "https://wa.me" ||
      !/^\/[1-9][0-9]{7,14}$/.test(url.pathname) ||
      url.username ||
      url.password
    )
      throw new RangeError("Destino no permitido");
    return url.origin + url.pathname + "?text=" + encodeURIComponent(saludo);
  }
  const destino = base.split("?")[0];
  if (
    canal !== "correo" ||
    !/^mailto:[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(destino)
  )
    throw new RangeError("Correo no permitido");
  return (
    destino +
    "?subject=" +
    encodeURIComponent("Academia DISMEK · " + tipo + " · " + tema) +
    "&body=" +
    encodeURIComponent(saludo)
  );
}
export function borrador(datos) {
  const partes = ["Hola, Academia DISMEK. " + datos.saludo];
  const resumen = [];
  if (datos.publico) resumen.push(datos.publico);
  if (datos.tipo) resumen.push(datos.tipo);
  if (resumen.length) partes.push(resumen.join(" · ") + ".");
  if (datos.objetivo) partes.push(datos.objetivo);
  if (!datos.equipo && datos.sesion) {
    const { duracion, tarifa, turno, flexible } = datos.sesion;
    let sesion =
      "Me interesa la asesoría virtual de " + duracion + " por " + tarifa + ".";
    if (turno)
      sesion +=
        (flexible
          ? " Si el turno flexible queda libre, prefiero el "
          : " Prefiero el ") +
        turno +
        " (hora de Colombia).";
    partes.push(sesion);
  }
  if (datos.equipo) {
    if (datos.cantidad)
      partes.push(
        datos.cantidad === "1"
          ? "Se prevé una persona."
          : "Se prevén " + datos.cantidad + " participantes.",
      );
    if (datos.empresa) partes.push("Objetivo del equipo\n" + datos.empresa);
  }
  const preferencias = [
    datos.nivel,
    datos.modalidad,
    datos.franja ? datos.franja + " (hora de Colombia)" : "",
  ].filter(Boolean);
  if (preferencias.length)
    partes.push("Mis preferencias son " + preferencias.join(" · ") + ".");
  return partes.join("\n\n");
}
