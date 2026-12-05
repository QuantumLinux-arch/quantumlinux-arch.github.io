const es = document.documentElement.lang === "es";
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const mobile = matchMedia("(max-width: 920px)");
const sidebar = document.querySelector("#sidebar");
const nav = sidebar.querySelector("nav");
const tongue = nav.querySelector(".lengua");
const links = [...nav.querySelectorAll("a")];
const sections = links.map((link) => document.querySelector(link.hash));
const menu = document.querySelector(".top button");
const veil = document.querySelector(".velo");

function setMenu(open, returnFocus = false) {
  if (returnFocus) menu.focus();
  sidebar.classList.toggle("abierta", open);
  sidebar.inert = mobile.matches && !open;
  menu.setAttribute("aria-expanded", String(open));
  if (open) nav.querySelector("[aria-current]").focus({ preventScroll: true });
}

menu.addEventListener("click", () => setMenu(!sidebar.classList.contains("abierta")));
veil.addEventListener("click", () => setMenu(false, true));
mobile.addEventListener("change", () => setMenu(false));
sidebar.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    if (mobile.matches) setMenu(false, true);
  });
});
addEventListener("keydown", (event) => {
  if (event.key === "Escape" && sidebar.classList.contains("abierta")) setMenu(false, true);
});

// El borde delantero se estira hacia el enlace activo y el otro lo sigue con rebote.
const spring = (x) => x <= 0 ? 0 : 1 - Math.exp(-6.5 * x) * Math.cos(10 * x);
const lerp = (a, b, x) => a + (b - a) * x;
let current = -1;
let tTop = 0;
let bottom = 38;
let animation;

function paint(left = 12) {
  tongue.style.top = `${tTop}px`;
  tongue.style.height = `${bottom - tTop}px`;
  tongue.style.left = `${left}px`;
}

function activate(index, animate) {
  if (index === current && animate) return;
  const link = links[index];
  links.forEach((item) => {
    item.classList.toggle("on", item === link);
    if (item === link) item.setAttribute("aria-current", "true");
    else item.removeAttribute("aria-current");
  });
  current = index;

  cancelAnimationFrame(animation);
  const radius = link.offsetHeight / 2;
  const origin = (tTop + bottom) / 2;
  const target = link.offsetTop + radius;
  function settle() {
    tTop = target - radius;
    bottom = target + radius;
    paint();
  }
  if (!animate || motion.matches) {
    settle();
    return;
  }

  const start = performance.now();
  const down = target >= origin;
  function step() {
    const seconds = (performance.now() - start) / 1000;
    if (seconds >= 0.75) {
      settle();
      return;
    }
    const lead = spring(Math.min(1, seconds / 0.5));
    const lag = spring(Math.min(1, Math.max(0, (seconds - 0.1) / 0.65)));
    tTop = lerp(origin - radius, target - radius, down ? lag : lead);
    bottom = Math.max(tTop + 20, lerp(origin + radius, target + radius, down ? lead : lag));
    paint(12 + Math.min(40, Math.max(0, bottom - tTop - 2 * radius) * 0.14));
    animation = requestAnimationFrame(step);
  }
  step();
}

function spy(animate) {
  let index = 0;
  const line = innerHeight * 0.35;
  sections.forEach((section, position) => {
    if (section.getBoundingClientRect().top < line) index = position;
  });
  if (scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 1) {
    index = sections.length - 1;
  }
  activate(index, animate);
}

addEventListener("scroll", () => spy(true), { passive: true });
addEventListener("resize", () => spy(false));
document.fonts.ready.then(() => spy(false));
spy(false);
setMenu(false);

// Estrella, logo hacia la barra y ola blanca.
function playIntro() {
  const intro = document.querySelector("#intro");
  let alreadyPlayed = false;
  try {
    alreadyPlayed = sessionStorage.getItem("qIntro") !== null;
  } catch {
    // El navegador puede restringir sessionStorage para los archivos locales.
  }
  if (alreadyPlayed || motion.matches || new URLSearchParams(location.search).has("sinintro")) {
    intro.remove();
    return;
  }
  const canvas = intro.querySelector("canvas");
  const context = canvas.getContext("2d");
  if (!context) {
    intro.remove();
    return;
  }
  try {
    sessionStorage.setItem("qIntro", "1");
  } catch {
    // La apertura aún puede ejecutarse en esta página.
  }

  const logo = document.querySelector(mobile.matches ? ".top img" : ".brand img");
  const destination = logo.getBoundingClientRect();
  const sidebarWidth = mobile.matches ? 0 : sidebar.offsetWidth;
  const width = innerWidth;
  const height = innerHeight;
  const scale = devicePixelRatio || 1;
  canvas.width = width * scale;
  canvas.height = height * scale;
  context.setTransform(scale, 0, 0, scale, 0, 0);

  const progress = (time, start, duration) => Math.max(0, Math.min(1, (time - start) / duration));
  const ease = (x) => x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2;
  const bounce = (x) => 1 + 2.6 * (x - 1) ** 3 + 1.6 * (x - 1) ** 2;
  const start = performance.now();

  function star(radius) {
    const curve = radius * 0.12;
    context.beginPath();
    context.moveTo(0, -radius);
    context.quadraticCurveTo(curve, -curve, radius, 0);
    context.quadraticCurveTo(curve, curve, 0, radius);
    context.quadraticCurveTo(-curve, curve, -radius, 0);
    context.quadraticCurveTo(-curve, -curve, 0, -radius);
    context.fill();
  }

  function frame() {
    const time = (performance.now() - start) / 1000;
    context.fillStyle = "#A9CCF7";
    context.fillRect(0, 0, width, height);

    const wave = ease(progress(time, 1, 0.7));
    const level = lerp(height + 30, -40, wave);
    const amplitude = 26 * (1 - wave) + 2;
    context.fillStyle = "#fff";
    context.beginPath();
    context.moveTo(sidebarWidth, height);
    for (let x = sidebarWidth; x <= width + 12; x += 12) {
      context.lineTo(x, level + Math.sin(x * 0.012 + time * 9) * amplitude
        + Math.sin(x * 0.031 - time * 6) * amplitude * 0.4);
    }
    context.lineTo(width, height);
    context.closePath();
    context.fill();

    const growth = spring(progress(time, 0.1, 0.7));
    const morph = ease(progress(time, 0.5, 0.3));
    const flight = ease(progress(time, 0.8, 0.5));
    if (morph < 1) {
      context.save();
      context.globalAlpha = 1 - morph;
      context.translate(width / 2, height / 2);
      context.rotate((1 - growth) * -0.6);
      star(70 * growth);
      context.restore();
    }
    if (morph > 0 && logo.complete && logo.naturalWidth) {
      const x = lerp(width / 2, destination.left + destination.width / 2, flight);
      const y = lerp(height / 2, destination.top + destination.height / 2, flight);
      const size = lerp(130, destination.width, flight) * lerp(0.4, 1, bounce(progress(time, 0.5, 0.4)));
      context.globalAlpha = morph;
      context.drawImage(logo, x - size / 2, y - size / 2, size, size);
      context.globalAlpha = 1;
    }

    intro.style.opacity = 1 - progress(time, 1.7, 0.3);
    if (time < 2) requestAnimationFrame(frame);
    else intro.remove();
  }

  frame();
}
playIntro();

const toast = document.querySelector(".toast");
let toastTimer;
function notify(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
}

document.querySelectorAll("[data-copy]").forEach((button) => {
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(button.dataset.copy);
      notify(es ? "Copiado" : "Copied");
    } catch {
      notify(es ? "No se pudo copiar" : "Couldn't copy");
    }
  });
});

const lightbox = document.querySelector(".lightbox");
const enlarged = lightbox.querySelector("img");
document.querySelectorAll(".shot").forEach((button) => {
  button.addEventListener("click", () => {
    const image = button.querySelector("img");
    enlarged.src = image.currentSrc || image.src;
    enlarged.alt = image.alt;
    lightbox.showModal();
  });
});
lightbox.addEventListener("click", () => lightbox.close());

if ("serviceWorker" in navigator && ["http:", "https:"].includes(location.protocol)) {
  addEventListener("load", () => {
    navigator.serviceWorker.register((es ? "" : "../") + "sw.js").catch(() => {});
  });
}
