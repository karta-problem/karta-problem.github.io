// Pitch site for the startup defence: landing in normal mode, full-screen slides in presenter mode (P).
import "./pitch.css";
import { CALC_PRESETS, CITY_CONFIGS, FUNDS, money, nf, revenue, type CalcInput } from "./model";

document.documentElement.classList.add("js");
// PDF export: closed <details> are not printed, so open the FAQ answers for the print.
addEventListener("beforeprint", () => document.querySelectorAll("details").forEach((d) => (d.open = true)));

/**
 * Customer validation. Fill in REAL numbers before the defence (interviews, survey, letters of intent):
 * the block on the "Технологии и готовность" slide appears only when at least one value is set.
 * Never put invented numbers here — judges ask for the raw data.
 */
const VALIDATION: { value: string; label: string }[] = [
  // { value: "42", label: "интервью с жителями Красноярска" },
  // { value: "312", label: "ответов в опросе, 78 % готовы пользоваться" },
  // { value: "1", label: "письмо о намерениях от управляющей компании" },
];

const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector(sel) as T | null;
const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => [...root.querySelectorAll(sel)] as T[];
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- static blocks from data ----------

function renderValidation(): void {
  const box = $("#validation");
  if (!box || !VALIDATION.length) return;
  box.innerHTML = `<h3>🗣️ Валидация с пользователями</h3><div class="val-row">${VALIDATION.map((v) => `<div><b>${v.value}</b><span>${v.label}</span></div>`).join("")}</div>`;
  box.hidden = false;
}

function renderFunds(): void {
  const box = $("#funds");
  if (!box) return;
  box.innerHTML =
    `<div class="funds-bar">${FUNDS.map((f) => `<i style="flex:${f.pct};background:${f.color}" title="${f.label}: ${f.pct} %"></i>`).join("")}</div>` +
    `<ul class="funds-legend">${FUNDS.map((f) => `<li><i style="background:${f.color}"></i><span>${f.label}</span><b>${nf(f.pct * 10)} тыс. ₽</b></li>`).join("")}</ul>`;
}

// ---------- city builder (national scalability) ----------

function initCityBuilder(): void {
  const pills = $("#cb-pills");
  const card = $("#cb-card");
  if (!pills || !card) return;

  const render = (id: string) => {
    const c = CITY_CONFIGS.find((x) => x.id === id) ?? CITY_CONFIGS[0]!;
    $$<HTMLButtonElement>("button", pills).forEach((b) => {
      const on = b.dataset.city === c.id;
      b.classList.toggle("on", on);
      b.setAttribute("aria-selected", String(on));
    });
    card.innerHTML = `
      <div class="cb-top">
        <div>
          <h4>${c.name}</h4>
          <span class="cb-reg">${c.region} · население ${c.pop}</span>
        </div>
        <span class="cb-status ${c.id === "krasnoyarsk" ? "live" : ""}">${c.status}</span>
      </div>
      <dl class="cb-stats">
        <div><dt>${c.districts}</dt><dd>районов в базе</dd></div>
        <div><dt>${c.tier}</dt><dd>тариф B2G</dd></div>
        <div><dt>${c.ukPotential}</dt><dd>рынок УК</dd></div>
      </dl>
      <div class="cb-focus">${c.focus.map((f) => `<span>${f}</span>`).join("")}</div>
      <div class="cb-code"><code>POSTGIS BBOX: ${c.bbox} · map: OSM/MapLibre · weather: Open-Meteo</code></div>
    `;
  };

  pills.innerHTML = CITY_CONFIGS.map(
    (c) => `<button type="button" role="tab" data-city="${c.id}">${c.name}</button>`,
  ).join("");
  pills.addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-city]");
    if (b?.dataset.city) render(b.dataset.city);
  });
  render(CITY_CONFIGS[0]!.id);
}

// ---------- counters and reveal ----------

function animateCount(el: HTMLElement): void {
  if (el.dataset.done) return;
  el.dataset.done = "1";
  const to = Number(el.dataset.to ?? 0);
  const dec = Number(el.dataset.dec ?? 0);
  const suffix = el.dataset.suffix ?? "";
  if (reduceMotion) {
    el.textContent = nf(to, dec) + suffix;
    return;
  }
  const t0 = performance.now();
  const dur = 1000;
  const tick = (t: number) => {
    const k = Math.min(1, (t - t0) / dur);
    const e = 1 - Math.pow(1 - k, 3);
    el.textContent = nf(to * e, dec) + suffix;
    if (k < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function initReveal(): void {
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add("in");
        $$(".count", e.target).forEach(animateCount);
        io.unobserve(e.target);
      }
    },
    { threshold: 0.14 },
  );
  $$(".slide").forEach((s) => io.observe(s));
}

function initNavHighlight(): void {
  const links = new Map($$<HTMLAnchorElement>(".topnav-links a").map((a) => [a.getAttribute("href")?.slice(1) ?? "", a]));
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        links.forEach((a) => a.classList.remove("on"));
        links.get(e.target.id)?.classList.add("on");
      }
    },
    { rootMargin: "-45% 0px -50% 0px" },
  );
  $$(".slide").forEach((s) => io.observe(s));
  addEventListener("scroll", () => $("#topnav")?.classList.toggle("scrolled", scrollY > 10), { passive: true });
}

// ---------- revenue calculator ----------

function initCalc(): void {
  const form = $("#calc");
  if (!form) return;
  const presetsBox = $("#presets");
  const get = (id: string) => $(`#${id}`) as HTMLInputElement;
  const val = (id: string) => Number(get(id).value);

  const syncPresetHighlight = (input: CalcInput) => {
    if (!presetsBox) return;
    $$<HTMLButtonElement>("button", presetsBox).forEach((b) => {
      const p = CALC_PRESETS.find((x) => x.id === b.dataset.preset);
      const match =
        !!p &&
        p.input.cities === input.cities &&
        p.input.check === input.check &&
        p.input.uk === input.uk &&
        p.input.ukp === input.ukp;
      b.classList.toggle("on", match);
    });
  };

  const update = () => {
    const input: CalcInput = { cities: val("cities"), check: val("check"), uk: val("uk"), ukp: val("ukp") };
    $$<HTMLOutputElement>("output[data-for]", form).forEach((o) => (o.textContent = nf(input[o.dataset.for as keyof CalcInput])));
    const r = revenue(input);
    $("#arr")!.textContent = money(r.arr);
    $("#infra")!.textContent = money(r.infra);
    $("#margin")!.textContent = `${nf(r.margin * 100)} %`;
    $("#ltv")!.textContent = money(r.ltvCity);
    syncPresetHighlight(input);
  };

  if (presetsBox) {
    presetsBox.innerHTML = CALC_PRESETS.map(
      (p) => `<button type="button" data-preset="${p.id}">${p.label}</button>`,
    ).join("");
    presetsBox.addEventListener("click", (e) => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-preset]");
      const p = CALC_PRESETS.find((x) => x.id === b?.dataset.preset);
      if (!p) return;
      get("cities").value = String(p.input.cities);
      get("check").value = String(p.input.check);
      get("uk").value = String(p.input.uk);
      get("ukp").value = String(p.input.ukp);
      update();
    });
  }

  form.addEventListener("input", update);
  update();
}

// ---------- live demo & B2G admin launch ----------

function skipAppOnboarding(): void {
  try {
    if (!localStorage.getItem("kgp.onboarded")) localStorage.setItem("kgp.onboarded", "true");
  } catch {
    // ignore storage errors in restricted contexts
  }
}

function startDemo(hash = "#/"): void {
  const f = $<HTMLIFrameElement>("#demo-frame");
  if (!f) return;
  skipAppOnboarding();
  const target = `./${hash}`;
  if (!f.getAttribute("src")) {
    f.src = target;
  } else {
    try {
      f.contentWindow!.location.hash = hash;
    } catch {
      f.src = target;
    }
  }
  f.hidden = false;
  $(".demo-start")?.remove();
  $$<HTMLButtonElement>(".demo-tabs .dtab").forEach((b) => b.classList.toggle("on", b.dataset.demo === hash));
}

function openAdminDemo(): void {
  try {
    localStorage.setItem("kgp.onboarded", "true");
    if (!localStorage.getItem("kgp.local.signedIn")) {
      localStorage.setItem("kgp.local.signedIn", "true");
      localStorage.setItem("kgp.local.user", JSON.stringify({ nick: "мэрия_демо", since: Date.now() }));
    }
    localStorage.setItem("kgp.moderator", "true");
  } catch {
    // ignore
  }
  window.open("./#/admin", "_blank", "noopener");
}

// ---------- presenter mode ----------

const slides = () => $$<HTMLElement>(".slide");
let cur = 0;
let timerLimit = 5 * 60;
let timerLeft = timerLimit;
let timerId: number | null = null;

function fit(slide: HTMLElement): void {
  const inner = $<HTMLElement>(".slide-in", slide);
  if (!inner) return;
  inner.style.transform = "";
  const availH = innerHeight - 74;
  const availW = innerWidth - 48;
  const k = Math.min(1, availH / inner.scrollHeight, availW / inner.scrollWidth);
  inner.style.transform = k < 1 ? `scale(${k})` : "";
}

function syncGridHighlight(): void {
  $$<HTMLButtonElement>("#pres-grid-list button").forEach((b, idx) => b.classList.toggle("on", idx === cur));
}

function buildGrid(): void {
  const list = $("#pres-grid-list");
  if (!list || list.childElementCount) return;
  list.innerHTML = slides()
    .map(
      (s, i) =>
        `<button type="button" data-jump="${i}"><span>${String(i + 1).padStart(2, "0")}</span><b>${s.dataset.title ?? s.id}</b></button>`,
    )
    .join("");
}

function toggleGrid(force?: boolean): void {
  const g = $("#pres-grid");
  if (!g) return;
  buildGrid();
  g.hidden = force !== undefined ? !force : !g.hidden;
  if (!g.hidden) syncGridHighlight();
}

function show(i: number): void {
  const list = slides();
  cur = Math.max(0, Math.min(list.length - 1, i));
  list.forEach((s, k) => s.classList.toggle("current", k === cur));
  const s = list[cur]!;
  s.classList.add("in");
  $$(".count", s).forEach(animateCount);
  if (s.id === "demo") startDemo();
  fit(s);
  $("#pres-count")!.textContent = `${cur + 1} / ${list.length}`;
  $("#pres-bar")!.style.width = `${((cur + 1) / list.length) * 100}%`;
  $("#pres-notes")!.innerHTML = `<b>${cur + 1}. ${s.dataset.title ?? ""}</b><p>${s.dataset.notes ?? ""}</p>`;
  syncGridHighlight();
  history.replaceState(null, "", `#${s.id}`);
}

function drawTimer(): void {
  const t = $("#pres-timer")!;
  const m = Math.floor(Math.abs(timerLeft) / 60);
  const sec = String(Math.abs(timerLeft) % 60).padStart(2, "0");
  t.textContent = `${timerLeft < 0 ? "−" : ""}${m}:${sec}`;
  t.classList.toggle("warn", timerLeft <= 60 && timerLeft > 0);
  t.classList.toggle("over", timerLeft <= 0);
  t.classList.toggle("run", timerId !== null);
  const mode = $("#pres-mode");
  if (mode) mode.textContent = `${timerLimit / 60}м`;
}

function toggleTimer(): void {
  if (timerId !== null) {
    clearInterval(timerId);
    timerId = null;
  } else {
    timerId = window.setInterval(() => {
      timerLeft--;
      drawTimer();
    }, 1000);
  }
  drawTimer();
}

function resetTimer(): void {
  if (timerId !== null) clearInterval(timerId);
  timerId = null;
  timerLeft = timerLimit;
  drawTimer();
}

function toggleTimerLimit(): void {
  timerLimit = timerLimit === 5 * 60 ? 3 * 60 : 5 * 60;
  resetTimer();
}

const presenting = () => document.body.classList.contains("present");

function enterPresent(): void {
  const hash = location.hash.slice(1);
  const list = slides();
  let start = list.findIndex((s) => s.id === hash);
  if (start < 0) {
    start = list.findIndex((s) => s.getBoundingClientRect().bottom > innerHeight * 0.4);
  }
  document.body.classList.add("present");
  $("#pres-ui")!.hidden = false;
  show(Math.max(0, start));
  drawTimer();
}

function exitPresent(): void {
  toggleGrid(false);
  document.body.classList.remove("present");
  $("#pres-ui")!.hidden = true;
  slides().forEach((s) => {
    s.classList.remove("current");
    const inner = $<HTMLElement>(".slide-in", s);
    if (inner) inner.style.transform = "";
  });
  if (document.fullscreenElement) void document.exitFullscreen();
  slides()[cur]?.scrollIntoView({ block: "start" });
}

function toggleFullscreen(): void {
  if (document.fullscreenElement) void document.exitFullscreen();
  else void document.documentElement.requestFullscreen?.().catch(() => undefined);
}

function initPresenter(): void {
  document.addEventListener("click", (e) => {
    const target = e.target as HTMLElement;
    const demoTab = target.closest<HTMLElement>("[data-demo]");
    if (demoTab?.dataset.demo) {
      startDemo(demoTab.dataset.demo);
      return;
    }
    const jump = target.closest<HTMLElement>("[data-jump]");
    if (jump?.dataset.jump != null) {
      toggleGrid(false);
      show(Number(jump.dataset.jump));
      return;
    }
    const el = target.closest<HTMLElement>("[data-act]");
    if (!el) return;
    const act = el.dataset.act;
    if (act === "present") enterPresent();
    else if (act === "exit") exitPresent();
    else if (act === "next") show(cur + 1);
    else if (act === "prev") show(cur - 1);
    else if (act === "grid") toggleGrid();
    else if (act === "tmode") toggleTimerLimit();
    else if (act === "notes") $("#pres-notes")!.hidden = !$("#pres-notes")!.hidden;
    else if (act === "fullscreen") toggleFullscreen();
    else if (act === "print") print();
    else if (act === "demo") startDemo();
    else if (act === "open-admin") openAdminDemo();
  });

  const timer = $("#pres-timer")!;
  timer.addEventListener("click", toggleTimer);
  timer.addEventListener("dblclick", resetTimer);

  document.addEventListener("keydown", (e) => {
    const tag = (e.target as HTMLElement).tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (!presenting()) {
      if (k === "p" || k === "з") {
        e.preventDefault();
        enterPresent();
      }
      return;
    }
    const gridOpen = !$("#pres-grid")!.hidden;
    if (k === "escape") {
      if (gridOpen) {
        e.preventDefault();
        toggleGrid(false);
      } else if (!document.fullscreenElement) {
        exitPresent();
      }
      return;
    }
    if (k === "g" || k === "п") {
      e.preventDefault();
      toggleGrid();
      return;
    }
    if (gridOpen) return;
    if (["arrowright", "arrowdown", "pagedown", " ", "enter"].includes(k)) {
      e.preventDefault();
      show(cur + 1);
    } else if (["arrowleft", "arrowup", "pageup", "backspace"].includes(k)) {
      e.preventDefault();
      show(cur - 1);
    } else if (k === "home") show(0);
    else if (k === "end") show(slides().length - 1);
    else if (k === "f" || k === "а") toggleFullscreen();
    else if (k === "n" || k === "т") $("#pres-notes")!.hidden = !$("#pres-notes")!.hidden;
    else if (k === "t" || k === "е") toggleTimer();
    else if (k === "m" || k === "ь") toggleTimerLimit();
    else if (k === "p" || k === "з") exitPresent();
  });

  // swipe on a phone or tablet
  let x0: number | null = null;
  document.addEventListener("touchstart", (e) => (x0 = presenting() ? (e.touches[0]?.clientX ?? null) : null), { passive: true });
  document.addEventListener("touchend", (e) => {
    if (x0 === null) return;
    const dx = (e.changedTouches[0]?.clientX ?? x0) - x0;
    if (Math.abs(dx) > 60) show(cur + (dx < 0 ? 1 : -1));
    x0 = null;
  });
  addEventListener("resize", () => presenting() && fit(slides()[cur]!));
  if (new URLSearchParams(location.search).has("present")) enterPresent();
}

renderValidation();
renderFunds();
initCityBuilder();
initReveal();
initNavHighlight();
initCalc();
initPresenter();
(window as unknown as { PITCH: unknown }).PITCH = { show, enterPresent, exitPresent, toggleGrid, revenue, money };
