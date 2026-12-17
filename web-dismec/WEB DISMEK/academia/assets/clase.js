import { ejemplo } from "./modelo.js";
import { evento } from "./sitio.js";

const sheet = document.querySelector("[data-experiment]");
const $ = (selector) => sheet.querySelector(selector);
const all = (selector) => Array.from(sheet.querySelectorAll(selector));
let power =
  location.hash === "#seis" && sheet.querySelector("button[data-power='6']")
    ? 6
    : 10;
let schedule = "turnos";
let answer = "";
const tried = new Set();
const ctx = {
  tema: "energia",
  origen:
    document.documentElement.dataset.pagina === "inicio" ? "inicio" : "clase",
};
function updateSwitch(selector, key, current) {
  for (const b of all(selector))
    b.setAttribute("aria-pressed", String(b.dataset[key] === String(current)));
}
function render() {
  const { intervalos, maximo, energia, cargas } = ejemplo(power, schedule);
  const juntos = schedule === "juntas";
  const first = intervalos[0].potencia,
    second = intervalos[1].potencia;
  const y1 = 120 - first * 6,
    y2 = 120 - second * 6;
  updateSwitch("[data-time]", "time", schedule);
  updateSwitch("[data-power]", "power", power);
  updateSwitch("[data-answer]", "answer", answer);
  sheet.dataset.time = schedule;
  sheet.dataset.power = String(power);
  const responses = {
    igual:
      "Correcto. Cada máquina funciona una hora en ambos casos. El máximo de potencia cambia y la energía acumulada se mantiene.",
    sube: "Al coincidir las cargas aumenta la potencia máxima. La segunda hora queda libre y la energía total se conserva.",
    baja: "El taller termina antes, pero cada máquina sigue funcionando una hora. El tiempo de cada carga y la energía total se mantienen.",
  };
  $("[data-feedback]").textContent = answer
    ? responses[answer] + " En los dos horarios son " + energia + " kWh."
    : "";
  $("[data-feedback]").classList.toggle("right", answer === "igual");
  all("[data-rated]").forEach((el) => (el.textContent = power));
  $("[data-profile]").setAttribute(
    "aria-label",
    cargas
      .map(
        (c, i) =>
          "Máquina " +
          (i + 1) +
          " de " +
          String(c.desde).padStart(2, "0") +
          ":00 a " +
          String(c.hasta).padStart(2, "0") +
          ":00, " +
          c.kw +
          " kW.",
      )
      .join(" "),
  );
  $("[data-max]").textContent = maximo + " kW";
  $("[data-max-graph]").textContent = maximo + " kW";
  $("[data-energy]").textContent = energia + " kWh";
  $("[data-line]").setAttribute("d", "M0 " + y1 + "H200V" + y2 + "H400");
  $("[data-area]").setAttribute(
    "d",
    "M0 120V" + y1 + "H200V" + y2 + "H400V120Z",
  );
  $("#graph-title").textContent =
    first + " kW de 08:00 a 09:00 y " + second + " kW de 09:00 a 10:00.";
  all("[data-interval]").forEach((tr, i) => {
    const values = [...intervalos[i].potencias, intervalos[i].potencia];
    tr.querySelectorAll("td").forEach(
      (td, j) => (td.textContent = values[j] + " kW"),
    );
  });
  $("[data-equation]").textContent =
    first + " kW × 1 h + " + second + " kW × 1 h = " + energia + " kWh.";
  const note = document.querySelector("[data-reading]");
  if (note)
    note.textContent =
      (juntos
        ? "Juntas, las máquinas suman " +
          first +
          " kW durante una hora. La segunda hora consumen 0 kWh."
        : "Por turnos hay una máquina encendida en cada hora. El máximo es " +
          maximo +
          " kW.") +
      " " +
      $("[data-equation]").textContent;
}
sheet.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  evento("clase_iniciada", ctx);
  tried.add(power + schedule);
  if (b.dataset.answer) answer = b.dataset.answer;
  if (b.dataset.time) schedule = b.dataset.time;
  if (b.dataset.power) {
    const v = Number(b.dataset.power);
    if (power !== v) answer = "";
    power = v;
  }
  tried.add(power + schedule);
  render();
  if (sheet.querySelector("[data-power]") && tried.size === 4) {
    document.querySelector("[data-compared]").hidden = false;
    evento("clase_completada", ctx);
  }
});
const trySix = document.querySelector("[data-six]");
if (trySix) {
  trySix.hidden = false;
  trySix.addEventListener("click", () => {
    const b = $('[data-power="6"]');
    b.click();
    b.focus({ preventScroll: true });
    sheet.scrollIntoView({ block: "start" });
  });
}
render();
sheet.classList.add("ready");

// La reproducción solo comienza por decisión del visitante. En HTML básico
// el enlace abre el MP4. El texto alternativo funciona incluso sin códec.
const play = document.querySelector(".play-episode");
const clip = document.querySelector(".player video");
if (play && clip && clip.canPlayType("video/mp4")) {
  const player = clip.closest(".player");
  const bar = player.querySelector(".transport");
  const seek = bar.querySelector("input");
  const toggle = bar.querySelector("[data-toggle]");
  const sound = bar.querySelector("[data-sound]");
  const cc = bar.querySelector("[data-cc]");
  const screen = bar.querySelector("[data-screen]");
  const status = player.querySelector("[data-player-status]");
  const clock = bar.querySelector("[data-clock]");
  const captions = clip.textTracks[0];
  const showTime = () => {
    const t = clip.currentTime;
    seek.value = String(t);
    clock.textContent =
      Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");
    seek.setAttribute(
      "aria-valuetext",
      Math.round(t) + " segundos de " + Math.round(clip.duration),
    );
  };
  const showState = () => {
    toggle.textContent = clip.ended
      ? "Repetir"
      : clip.paused
        ? "Reproducir"
        : "Pausar";
    sound.textContent = clip.muted ? "Activar audio" : "Silenciar";
  };
  const fail = () => {
    clip.hidden = bar.hidden = true;
    play.hidden = false;
    play.removeEventListener("click", start);
    status.textContent =
      "El reproductor no está disponible. Abre el MP4 con el enlace o lee la transcripción.";
  };
  const resume = async () => {
    try {
      await clip.play();
      status.textContent = "";
    } catch {
      if (clip.error) return fail();
      status.textContent = "Usa el botón Reproducir para iniciar el video.";
      showState();
    }
  };
  function start(e) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.button > 0)
      return;
    e.preventDefault();
    if (clip.src) return;
    status.textContent = "Cargando el video…";
    clip.addEventListener(
      "loadedmetadata",
      () => {
        clip.hidden = bar.hidden = false;
        play.hidden = true;
        seek.max = String(clip.duration);
        toggle.focus({ preventScroll: true });
        showTime();
        showState();
      },
      { once: true },
    );
    clip.src = play.href;
    captions.mode = "showing";
    resume();
  }
  play.addEventListener("click", start);
  clip.addEventListener("error", fail);
  clip.addEventListener("timeupdate", showTime);
  for (const name of ["volumechange", "play", "pause", "ended"])
    clip.addEventListener(name, showState);
  const alternate = () => (clip.paused ? resume() : clip.pause());
  toggle.addEventListener("click", alternate);
  clip.addEventListener("click", alternate);
  sound.addEventListener("click", () => (clip.muted = !clip.muted));
  seek.addEventListener("input", () => {
    clip.currentTime = seek.valueAsNumber;
    showTime();
  });
  cc.addEventListener("click", () => {
    captions.mode = captions.mode === "showing" ? "disabled" : "showing";
    cc.setAttribute("aria-pressed", String(captions.mode === "showing"));
  });
  if (document.fullscreenEnabled && player.requestFullscreen) {
    screen.hidden = false;
    screen.addEventListener("click", async () => {
      try {
        if (document.fullscreenElement === player)
          await document.exitFullscreen();
        else await player.requestFullscreen();
      } catch {
        status.textContent = "El navegador no permite ampliar esta vista.";
      }
    });
    document.addEventListener(
      "fullscreenchange",
      () =>
        (screen.textContent =
          document.fullscreenElement === player ? "Reducir" : "Ampliar"),
    );
  }
}
