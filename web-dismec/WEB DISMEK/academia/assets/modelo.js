/** Suma potencia activa en intervalos semiabiertos [inicio, fin), en horas. */
export function perfil(cargas, inicio = 8, fin = 10) {
  if (
    !Array.isArray(cargas) ||
    !cargas.length ||
    !Number.isFinite(inicio) ||
    !Number.isFinite(fin) ||
    inicio >= fin
  )
    throw new RangeError(
      "Se requiere un intervalo de tiempo válido y al menos una carga.",
    );
  const cortes = new Set([inicio, fin]);
  for (const carga of cargas) {
    const { desde, hasta, kw } = carga;
    if (
      ![desde, hasta, kw].every(Number.isFinite) ||
      desde >= hasta ||
      desde < inicio ||
      hasta > fin ||
      kw < 0
    )
      throw new RangeError(
        "Revise la potencia y las horas de operación de cada máquina.",
      );
    cortes.add(desde);
    cortes.add(hasta);
  }
  const horas = [...cortes].sort((a, b) => a - b);
  const intervalos = horas.slice(0, -1).map((desde, i) => {
    const hasta = horas[i + 1];
    const potencias = cargas.map((c) =>
      c.desde <= desde && desde < c.hasta ? c.kw : 0,
    );
    const potencia = potencias.reduce((a, b) => a + b, 0);
    return {
      desde,
      hasta,
      potencias,
      potencia,
      energia: potencia * (hasta - desde),
    };
  });
  return {
    intervalos,
    energia: intervalos.reduce((s, i) => s + i.energia, 0),
    maximo: Math.max(...intervalos.map((i) => i.potencia)),
  };
}

export function ejemplo(kw, modo) {
  if (![10, 6].includes(kw) || !["turnos", "juntas"].includes(modo))
    throw new RangeError("Seleccione un caso de la clase.");
  const hora2 = modo === "turnos" ? 9 : 8;
  const cargas = [
    { kw, desde: 8, hasta: 9 },
    { kw, desde: hora2, hasta: hora2 + 1 },
  ];
  // El corte de las 09:00 queda incluido incluso si la segunda hora está vacía.
  return { ...perfil(cargas), cargas };
}
