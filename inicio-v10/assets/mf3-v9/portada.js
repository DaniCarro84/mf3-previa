const v9Script = document.currentScript.src;
"use strict";

const portada = document.querySelector(".portada");
const escena = portada.querySelector(".escena");
const foto = portada.querySelector(".foto-inicial");
const video = portada.querySelector("video");
const controles = Array.from(portada.querySelectorAll("button"));
const vistas = Array.from(portada.querySelectorAll("[data-vista]"));
const rotulos = portada.querySelector(".rotulos");
const piezas = Array.from(rotulos.querySelectorAll("[data-pieza]"));
const estado = portada.querySelector("#estado-portada");
const movil = matchMedia("(max-width: 680px)");
const movimiento = matchMedia("(prefers-reduced-motion: reduce)");
const ahorro = matchMedia("(prefers-reduced-data: reduce)");
const red = navigator.connection;
const tiempos = window.tiemposSala;
const archivos = { arquitectura: "linea", ingenieria: "solidos" };
const nombres = { arquitectura: "Arquitectura", ingenieria: "Ingeniería", diseno: "Diseño" };
let retenida = null;
let varianteCargada;
let sesion = 0;
let visible = true;
let fallos = 0;
let reloj;

const variante = () => movil.matches ? "movil" : "escritorio";
const secuencia = () => tiempos?.encuadres[variante()];
const quieta = () => movimiento.matches || ahorro.matches || red?.saveData;
const animable = () => tiempos?.secuencia && !quieta();

function marcar(fase) {
  if (portada.dataset.fase === fase) return;
  portada.dataset.faseAnterior = portada.dataset.fase;
  portada.dataset.fase = fase;
  for (const boton of controles) {
    boton.setAttribute("aria-pressed", String(boton.closest(".disciplina").dataset.disciplina === fase));
  }
}

function proyectarRotulos() {
  const encuadre = secuencia();
  if (!encuadre) return;
  const { width, height } = escena.getBoundingClientRect();
  const escala = Math.max(width / encuadre.ancho, height / encuadre.alto);
  const ancho = encuadre.ancho * escala;
  const alto = encuadre.alto * escala;
  const caja = escena.getBoundingClientRect();

  for (const rotulo of piezas) {
    const pieza = encuadre.piezas[rotulo.dataset.pieza];
    const x = ancho * pieza.x_porcentaje / 100 - (ancho - width) / 2;
    const y = alto * pieza.y_porcentaje / 100 - (alto - height) * 0.54;
    const texto = rotulo.querySelector("span");
    const etiqueta = texto.getBoundingClientRect();
    const bordeX = etiqueta.right - caja.left;
    const bordeY = etiqueta.bottom - caja.top;
    const linea = rotulo.querySelector("path");
    const codo = bordeX + 12;
    const recorrido = movil.matches && rotulo.dataset.pieza === "bastidor"
      ? `H ${codo} V ${bordeY}`
      : `L ${codo} ${bordeY}`;
    linea.setAttribute("d", `M ${x} ${y} ${recorrido} H ${etiqueta.left - caja.left}`);
    rotulo.dataset.dentro = String(x >= 0 && x <= width && y >= 0 && y <= height);
  }
  rotular(video.hidden ? null : video.currentTime);
}

function rotular(segundo) {
  const configuracion = secuencia()?.piezas;
  const fija = video.hidden && portada.dataset.fase === "ingenieria";
  for (const rotulo of piezas) {
    const intervalo = configuracion?.[rotulo.dataset.pieza]?.senalable;
    const t = segundo ?? -1;
    const opacidad = fija ? 1 : intervalo ? Math.max(0, Math.min(1,
      (t - intervalo.inicio) / tiempos.fundido, (intervalo.fin - t) / tiempos.fundido
    )) : 0;
    const visible = rotulo.dataset.dentro === "true" && opacidad > 0;
    rotulo.style.opacity = visible ? opacidad : 0;
    rotulo.setAttribute("aria-hidden", String(!visible));
  }
}

function sincronizar(segundo) {
  const datos = secuencia();
  const fase = segundo < datos.solidos.inicio || segundo >= datos.vuelta.inicio + 0.55 ? "arquitectura" :
    segundo < datos.color.inicio ? "ingenieria" : "diseno";
  marcar(fase);
  rotular(segundo);
}

function siguienteFotograma() {
  if (video.hidden || video.paused) return;
  if (video.requestVideoFrameCallback) {
    reloj = video.requestVideoFrameCallback((_, fotograma) => {
      sincronizar(fotograma.mediaTime);
      siguienteFotograma();
    });
  } else {
    reloj = requestAnimationFrame(() => {
      sincronizar(video.currentTime);
      siguienteFotograma();
    });
  }
}

function anularReloj() {
  if (video.cancelVideoFrameCallback) video.cancelVideoFrameCallback(reloj);
  else cancelAnimationFrame(reloj);
}

function detener(conservarFotograma = false) {
  sesion++;
  video.pause();
  if (!conservarFotograma) video.hidden = true;
  anularReloj();
}

async function mostrarFija(fase) {
  const solicitud = ++sesion;
  const vista = vistas.find(elemento => elemento.dataset.vista === fase);
  const archivo = archivos[fase];
  if (archivo && vista.dataset.archivo !== variante()) {
    const tipo = variante();
    const fija = new Image();
    fija.alt = "";
    fija.src = new URL(".", v9Script).href + "media/" + archivo + "-" + tipo + ".avif";
    try {
      await fija.decode();
    } catch {
      fija.src = new URL(".", v9Script).href + "media/" + archivo + "-" + tipo + ".webp";
      try { await fija.decode(); } catch { return false; }
    }
    if (solicitud !== sesion) return false;
    vista.replaceChildren(fija);
    vista.dataset.archivo = tipo;
  }
  if (solicitud !== sesion) return false;
  video.hidden = true;
  for (const elemento of vistas) elemento.hidden = elemento !== vista;
  marcar(fase);
  rotular(null);
  return true;
}

async function reproducir(inicio = 0, respaldo = "diseno") {
  if (!animable() || retenida || !visible) return;
  const solicitud = ++sesion;
  const tipo = variante();
  if (tipo !== varianteCargada) {
    const formatos = [
      { extension: "webm", tipo: 'video/webm; codecs="vp9"' },
      { extension: "mp4", tipo: "video/mp4" }
    ].filter(formato => video.canPlayType(formato.tipo));
    const fuentes = formatos.map(formato => {
      const fuente = document.createElement("source");
      fuente.src = new URL(".", v9Script).href + "media/sala-" + tipo + "." + formato.extension;
      fuente.type = formato.tipo;
      fuente.addEventListener("error", () => {
        fallos++;
        if (fallos === fuentes.length && varianteCargada === tipo) {
          detener();
          mostrarFija(respaldo);
        }
      });
      return fuente;
    });
    if (!fuentes.length) return;
    fallos = 0;
    video.muted = true;
    video.loop = true;
    video.replaceChildren(...fuentes);
    video.load();
    varianteCargada = tipo;
  }
  if (inicio !== null) video.currentTime = inicio;
  try { await video.play(); } catch {
    if (solicitud === sesion) mostrarFija(respaldo);
    return;
  }
  if (solicitud !== sesion) return;
  video.hidden = false;
  sincronizar(video.currentTime);
  anularReloj();
  siguienteFotograma();
}

for (const boton of controles) {
  boton.previousElementSibling.hidden = true;
  boton.hidden = false;
  boton.addEventListener("click", async () => {
    const fase = boton.closest(".disciplina").dataset.disciplina;
    if (retenida === fase && animable()) {
      retenida = null;
      const datos = secuencia();
      const inicio = { arquitectura: datos.linea.inicio, ingenieria: datos.solidos.inicio, diseno: datos.quieta.inicio };
      estado.textContent = "Secuencia reanudada desde " + nombres[fase] + ".";
      reproducir(inicio[fase], fase);
      return;
    }
    retenida = fase;
    detener(true);
    const mostrada = await mostrarFija(fase);
    if (mostrada) {
      estado.textContent = nombres[fase] + (animable()
        ? ". Vista fija. Vuelve a pulsar para reanudar la secuencia."
        : ". Vista fija.");
    } else if (retenida === fase) {
      estado.textContent = "La vista de " + nombres[fase] + " no se ha podido cargar.";
    }
  });
}
portada.dataset.controles = "";

const menu = document.querySelector(".menu-movil");
document.addEventListener("click", evento => {
  if (menu.open && !menu.contains(evento.target)) menu.open = false;
});
menu.addEventListener("keydown", evento => {
  if (evento.key === "Escape" && menu.open) {
    menu.open = false;
    menu.querySelector("summary").focus();
  }
});

new ResizeObserver(proyectarRotulos).observe(escena);
document.fonts.ready.then(proyectarRotulos);
movil.addEventListener("change", () => {
  detener();
  mostrarFija(retenida || "diseno").then(() => reproducir());
});

function ajustarPreferencias() {
  portada.toggleAttribute("data-ahorro", Boolean(red?.saveData));
  if (quieta()) {
    detener();
    mostrarFija(retenida || "diseno");
  } else {
    reproducir();
  }
}
movimiento.addEventListener("change", ajustarPreferencias);
ahorro.addEventListener("change", ajustarPreferencias);
red?.addEventListener("change", ajustarPreferencias);
portada.toggleAttribute("data-ahorro", Boolean(red?.saveData));

let primeraPintura = false;
new IntersectionObserver(([entrada]) => {
  visible = entrada.isIntersecting;
  if (!visible) {
    video.pause();
    anularReloj();
  } else if (primeraPintura && video.paused) {
    reproducir(varianteCargada ? null : 0);
  }
}, { threshold: 0.1 }).observe(escena);

function iniciarTrasLaFoto() {
  if (primeraPintura) return;
  primeraPintura = true;
  if (animable() && !retenida && video.paused) reproducir();
}

if (animable()) {
  const cargarEnSegundoPlano = () => setTimeout(iniciarTrasLaFoto, 1250);
  if (globalThis.PerformanceObserver?.supportedEntryTypes?.includes("largest-contentful-paint")) {
    const pintura = new PerformanceObserver(lista => {
      if (lista.getEntries().some(entrada => entrada.element === foto)) {
        pintura.disconnect();
        cargarEnSegundoPlano();
      }
    });
    pintura.observe({ type: "largest-contentful-paint", buffered: true });
    foto.decode().catch(() => {}).then(() => setTimeout(() => {
      pintura.disconnect();
      iniciarTrasLaFoto();
    }, 3500));
  } else {
    foto.decode().catch(() => {}).then(() => requestAnimationFrame(cargarEnSegundoPlano));
  }
}
