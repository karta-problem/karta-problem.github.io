// Three redesigned, civic-meaningful urban mini-games:
// 1. «Городской диспетчер» (real-time incident triage & crew dispatch over a Krasnoyarsk quarter map)
// 2. «Урбан-сканер» (interactive SVG street panorama where you spot real urban defects)
// 3. «Инспектор города» (timed civic & legal blitz cases with explanations)
import { esc, ico } from "../domain/format";
import { $ } from "../ui/dom";
import { buzz, confetti, sfx } from "./fx";
import { game, GAME_DAILY_CAP } from "./game";

export interface MiniGame {
  id: string;
  name: string;
  icon: string;
  tagline: string;
  rules: string;
  rate: string;
}

export const MINIGAMES: MiniGame[] = [
  {
    id: "dispatch",
    name: "Городской диспетчер",
    icon: "support_agent",
    tagline: "Назначайте бригады на срочные сигналы района",
    rules: "40 секунд. На карте квартала появляются инциденты. Выберите точку и отправьте профильную службу, пока таймер срочности не истёк. Серия верных решений умножает очки.",
    rate: "до 35 Б в день",
  },
  {
    id: "scanner",
    name: "Урбан-сканер",
    icon: "radar",
    tagline: "Найдите 6 скрытых нарушений на панораме улицы",
    rules: "Осмотрите сибирский двор и улицу: найдите все 6 реальных дефектов городской среды на скорость и узнайте, кто отвечает за каждый из них.",
    rate: "до 35 Б в день",
  },
  {
    id: "cases",
    name: "Инспектор города",
    icon: "fact_check",
    tagline: "Блиц-кейсы по службам, 152-ФЗ и 59-ФЗ",
    rules: "7 практических ситуаций из жизни Красноярска. Выбирайте верное решение — с кратким разбором правил после каждого вопроса.",
    rate: "3 Б за верный кейс",
  },
];

type End = (gameId: string, score: number) => { coins: number; best: boolean; capped: boolean };

let cleanup: (() => void) | null = null;
export const gameOpen = (): boolean => !!$("#game-root")?.innerHTML;

export function closeGame(): void {
  cleanup?.();
  cleanup = null;
  const r = $("#game-root");
  if (r) r.innerHTML = "";
}

/** Opens the intro card of a simulator; the round starts on "Начать". */
export function openGame(id: string, onEnd: End): void {
  const g = MINIGAMES.find((x) => x.id === id);
  const root = $("#game-root");
  if (!g || !root) return;
  closeGame();
  root.innerHTML = `<div class="game-scrim"><div class="game-box" role="dialog" aria-modal="true" aria-label="Симулятор: ${esc(g.name)}">
    <div class="game-head"><span class="game-ico">${ico(g.icon, "fill")}</span><b class="grow">${esc(g.name)}</b><span class="game-chip num" id="g-score" aria-label="Очки">0</span><span class="game-chip num" id="g-aux"></span><button class="icon-btn" data-g="close" aria-label="Закрыть">${ico("close")}</button></div>
    <div class="game-stage" id="g-stage"></div>
  </div></div>`;
  root.querySelector<HTMLElement>("[data-g=close]")?.addEventListener("click", closeGame);
  root.querySelector(".game-scrim")?.addEventListener("click", (e) => {
    if ((e.target as HTMLElement).classList.contains("game-scrim")) closeGame();
  });
  intro(g, onEnd);
}

const stage = (): HTMLElement => $("#g-stage") as HTMLElement;
const setScore = (n: number) => {
  const el = $("#g-score");
  if (el) el.textContent = String(n);
};
const setAux = (t: string) => {
  const el = $("#g-aux");
  if (el) el.textContent = t;
};

function intro(g: MiniGame, onEnd: End): void {
  const best = game().best[g.id] ?? 0;
  stage().innerHTML = `<div class="game-card"><div class="game-big">${ico(g.icon, "fill")}</div><h3>${esc(g.tagline)}</h3><p>${esc(g.rules)}</p>
    <p class="small muted">Лучший результат: <b class="num">${best}</b> · награда: ${esc(g.rate)} (лимит ${GAME_DAILY_CAP} Б/день)</p>
    <button class="btn primary block" data-g="start">${ico("sports_esports")}Начать раунд</button></div>`;
  stage().querySelector("[data-g=start]")?.addEventListener("click", () => run(g, onEnd));
  setScore(0);
  setAux("");
}

function finish(g: MiniGame, score: number, onEnd: End, note = ""): void {
  cleanup?.();
  cleanup = null;
  const r = onEnd(g.id, score);
  sfx(r.best && score > 0 ? "level" : "coin");
  if (r.best && score > 0) confetti();
  const verdict = score === 0 ? "Попробуйте ещё раз" : r.best ? "Новый личный рекорд" : "Отличная работа";
  stage().innerHTML = `<div class="game-card"><div class="game-score-big num">${score}</div><h3>${verdict}</h3>
    ${note ? `<p class="small">${esc(note)}</p>` : ""}
    <p>${r.coins ? `Начислено +${r.coins} Б на баланс города` : r.capped ? "Дневной лимит баллов за этот симулятор уже получен — можно улучшать рекорд" : "Завершите больше задач, чтобы получить баллы"}</p>
    <div class="row"><button class="btn outline grow" data-g="exit">Закрыть</button><button class="btn primary grow" data-g="again">${ico("replay")}Сыграть ещё</button></div></div>`;
  stage().querySelector("[data-g=exit]")?.addEventListener("click", closeGame);
  stage().querySelector("[data-g=again]")?.addEventListener("click", () => run(g, onEnd));
}

function run(g: MiniGame, onEnd: End): void {
  setScore(0);
  const done = (score: number, note?: string) => finish(g, score, onEnd, note);
  if (g.id === "dispatch") dispatchGame(done);
  else if (g.id === "scanner") scannerGame(done);
  else casesGame(done);
}

// ---------- 1. Городской диспетчер ----------

type CrewId = "roads" | "light" | "uk" | "tko";

interface DispatchIncident {
  uid: number;
  x: number;
  y: number;
  crew: CrewId;
  icon: string;
  label: string;
  color: string;
  ttl: number;
  maxTtl: number;
}

const CREWS: { id: CrewId; name: string; icon: string }[] = [
  { id: "roads", name: "УДИБ · Дороги", icon: "add_road" },
  { id: "light", name: "Горсвет · Свет", icon: "lightbulb" },
  { id: "uk", name: "УК · Двор и крыша", icon: "holiday_village" },
  { id: "tko", name: "Оператор ТКО", icon: "delete" },
];

const INCIDENT_TYPES: { crew: CrewId; icon: string; label: string; color: string }[] = [
  { crew: "roads", icon: "add_road", label: "Провал асфальта", color: "#5b5f97" },
  { crew: "roads", icon: "directions_bus", label: "Разбитая остановка", color: "#0b6c78" },
  { crew: "light", icon: "lightbulb", label: "Тёмный переход", color: "#c08a00" },
  { crew: "light", icon: "electric_bolt", label: "Не горит фонарь", color: "#b57b00" },
  { crew: "uk", icon: "warning", label: "Сосульки у входа", color: "#c43227" },
  { crew: "uk", icon: "ac_unit", label: "Наледь во дворе", color: "#2f7fb5" },
  { crew: "tko", icon: "delete", label: "Переполнен бак", color: "#5a7026" },
  { crew: "tko", icon: "recycling", label: "Свалка у гаражей", color: "#6b7b2a" },
];

const SLOTS: [number, number][] = [
  [20, 26],
  [50, 22],
  [78, 28],
  [28, 56],
  [58, 52],
  [80, 62],
  [18, 76],
  [48, 76],
];

function dispatchGame(done: (score: number, note?: string) => void): void {
  let score = 0;
  let left = 40;
  let misses = 0;
  let combo = 0;
  let resolved = 0;
  let uid = 1;
  let selectedId: number | null = null;
  let incidents: DispatchIncident[] = [];

  stage().innerHTML = `
    <div class="disp-bar">
      <span class="disp-health" id="disp-hp">Надёжность: 3 / 3</span>
      <span id="disp-combo" class="num">Серия ×1</span>
    </div>
    <div class="disp-map" id="disp-map" aria-label="Карта квартала для диспетчеризации">
      <svg class="disp-bg" viewBox="0 0 400 300" preserveAspectRatio="none">
        <path d="M0 245 Q130 220 260 248 T400 232 L400 300 L0 300 Z" fill="#a8cce2"/>
        <rect x="24" y="24" width="110" height="72" rx="12" fill="#d7e6d0" opacity=".8"/>
        <rect x="260" y="130" width="116" height="74" rx="12" fill="#d7e6d0" opacity=".75"/>
        <path d="M0 118 L400 118 M158 0 L158 250 M282 0 L282 246 M0 198 L400 198" stroke="#ffffff" stroke-width="10" fill="none"/>
        <path d="M0 118 L400 118" stroke="#f5da8d" stroke-width="4" fill="none"/>
      </svg>
      <div id="disp-pins"></div>
    </div>
    <div class="disp-hint" id="disp-hint">Выберите точку на карте и назначьте службу</div>
    <div class="disp-crews">${CREWS.map((c) => `<button type="button" class="disp-crew" data-crew="${c.id}">${ico(c.icon)}<span>${esc(c.name)}</span></button>`).join("")}</div>`;

  const pinsBox = $("#disp-pins") as HTMLElement;
  const hint = $("#disp-hint") as HTMLElement;
  const hpEl = $("#disp-hp") as HTMLElement;
  const comboEl = $("#disp-combo") as HTMLElement;

  const pickActive = (): DispatchIncident | null => {
    const found = incidents.find((x) => x.uid === selectedId);
    if (found) return found;
    if (!incidents.length) return null;
    // Auto-focus the most urgent incident so play feels snappy on both desktop and mobile
    const urgent = incidents.slice().sort((a, b) => a.ttl - b.ttl)[0]!;
    selectedId = urgent.uid;
    return urgent;
  };

  const renderPins = () => {
    const active = pickActive();
    pinsBox.innerHTML = incidents
      .map((inc) => {
        const pct = Math.max(0, Math.round((inc.ttl / inc.maxTtl) * 100));
        const urgent = pct <= 35;
        return `<button type="button" class="disp-pin ${active?.uid === inc.uid ? "selected" : ""} ${urgent ? "urgent" : ""}" data-inc="${inc.uid}" style="left:${inc.x}%;top:${inc.y}%;background:${inc.color};color:#fff" aria-label="${esc(inc.label)}">
          ${ico(inc.icon, "fill")}
          <span class="disp-lbl">${esc(inc.label)} · ${Math.ceil(inc.ttl)}с</span>
        </button>`;
      })
      .join("");
    if (active) hint.textContent = `Активный сигнал: «${active.label}» — какую службу отправить?`;
    else hint.textContent = "Ожидаем новые сигналы по району…";
    const okLeft = Math.max(0, 3 - misses);
    hpEl.textContent = `Надёжность: ${okLeft} / 3`;
    hpEl.classList.toggle("low", okLeft <= 1);
    const mult = combo >= 5 ? 3 : combo >= 2 ? 2 : 1;
    comboEl.textContent = `Серия ×${mult}`;
  };

  const spawn = () => {
    if (incidents.length >= 4) return;
    const busy = new Set(incidents.map((i) => `${i.x},${i.y}`));
    const free = SLOTS.filter(([x, y]) => !busy.has(`${x},${y}`));
    if (!free.length) return;
    const [x, y] = free[Math.floor(Math.random() * free.length)]!;
    const spec = INCIDENT_TYPES[Math.floor(Math.random() * INCIDENT_TYPES.length)]!;
    const maxTtl = Math.max(6.5, 10 - (40 - left) * 0.07);
    incidents.push({ uid: uid++, x, y, ...spec, ttl: maxTtl, maxTtl });
    renderPins();
  };

  pinsBox.addEventListener("click", (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLElement>("[data-inc]");
    if (!btn) return;
    selectedId = Number(btn.dataset.inc);
    sfx("tap");
    renderPins();
  });

  stage().querySelectorAll<HTMLButtonElement>("[data-crew]").forEach((btn) =>
    btn.addEventListener("click", () => {
      const target = pickActive();
      if (!target) return;
      const crew = btn.dataset.crew as CrewId;
      if (crew === target.crew) {
        combo++;
        resolved++;
        const mult = combo >= 5 ? 3 : combo >= 2 ? 2 : 1;
        const speedBonus = target.ttl / target.maxTtl > 0.55 ? 5 : 0;
        score += 10 * mult + speedBonus;
        incidents = incidents.filter((x) => x.uid !== target.uid);
        selectedId = null;
        sfx("coin");
        btn.classList.add("ok");
        setTimeout(() => btn.classList.remove("ok"), 260);
        setScore(score);
        if (incidents.length === 0) spawn();
        else renderPins();
      } else {
        combo = 0;
        score = Math.max(0, score - 4);
        sfx("hit");
        buzz(40);
        btn.classList.add("err");
        setTimeout(() => btn.classList.remove("err"), 300);
        hint.textContent = "Непрофильная бригада — выберите другую службу";
        setScore(score);
      }
    }),
  );

  spawn();
  spawn();
  setAux(`${left} с`);

  const tick = setInterval(() => {
    for (let i = incidents.length - 1; i >= 0; i--) {
      incidents[i]!.ttl -= 0.25;
      if (incidents[i]!.ttl <= 0) {
        incidents.splice(i, 1);
        misses++;
        combo = 0;
        sfx("hit");
        buzz(60);
      }
    }
    if (misses >= 3) {
      done(score, `Обработано сигналов: ${resolved}. Три инцидента вышли за срок реакции.`);
      return;
    }
    renderPins();
  }, 250);

  const sec = setInterval(() => {
    left--;
    setAux(`${left} с`);
    if (left <= 0) {
      done(score, `Обработано сигналов: ${resolved} за 40 секунд.`);
      return;
    }
    if (left % 3 === 0 || incidents.length < 2) spawn();
  }, 1000);

  cleanup = () => {
    clearInterval(tick);
    clearInterval(sec);
  };
}

// ---------- 2. Урбан-сканер: осмотр панорамы улицы ----------

interface ScanDefect {
  id: string;
  label: string;
  org: string;
  cx: number;
  cy: number;
  r: number;
}

const SCAN_DEFECTS: ScanDefect[] = [
  { id: "icicles", label: "Сосульки на кровле", org: "УК / собственник здания", cx: 106, cy: 76, r: 28 },
  { id: "lamp", label: "Не горит фонарь", org: "Служба наружного освещения", cx: 215, cy: 78, r: 26 },
  { id: "stop", label: "Разбитое стекло остановки", org: "Департамент транспорта", cx: 318, cy: 158, r: 30 },
  { id: "trash", label: "Переполнен контейнер", org: "Регоператор ТКО", cx: 64, cy: 196, r: 28 },
  { id: "pothole", label: "Яма на проезжей части", org: "МКУ «УДИБ»", cx: 205, cy: 248, r: 30 },
  { id: "manhole", label: "Сдвинут люк во дворе", org: "УК / ресурсная служба", cx: 342, cy: 238, r: 26 },
];

function scannerGame(done: (score: number, note?: string) => void): void {
  const found = new Set<string>();
  let score = 0;
  let left = 35;
  let mistakes = 0;

  stage().innerHTML = `
    <div class="scan-wrap">
      <svg class="scan-svg" id="scan-svg" viewBox="0 0 400 285" role="img" aria-label="Панорама улицы: найдите 6 городских нарушений">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#c8dde7"/><stop offset="100%" stop-color="#ebe8de"/></linearGradient>
        </defs>
        <rect width="400" height="285" fill="url(#sky)"/>
        <!-- distant silhouettes -->
        <rect x="210" y="96" width="56" height="86" rx="4" fill="#d3d7d2"/>
        <rect x="274" y="108" width="44" height="74" rx="4" fill="#ccd2cd"/>
        <!-- residential building -->
        <rect x="18" y="64" width="142" height="122" rx="6" fill="#d8cfc1" stroke="#8f8679" stroke-width="2"/>
        <rect x="12" y="56" width="154" height="14" rx="4" fill="#6b7470"/>
        <g fill="#f6f4ee" stroke="#9b9487" stroke-width="1.5">
          <rect x="34" y="84" width="24" height="26" rx="3"/><rect x="74" y="84" width="24" height="26" rx="3"/><rect x="114" y="84" width="24" height="26" rx="3"/>
          <rect x="34" y="122" width="24" height="26" rx="3"/><rect x="74" y="122" width="24" height="26" rx="3"/><rect x="114" y="122" width="24" height="26" rx="3"/>
        </g>
        <rect x="112" y="156" width="26" height="30" rx="3" fill="#6e7772"/>
        <!-- sidewalk & road -->
        <rect y="184" width="400" height="36" fill="#d7d2c6"/>
        <rect y="220" width="400" height="65" fill="#777c79"/>
        <line x1="0" y1="252" x2="400" y2="252" stroke="#f0ede4" stroke-width="3" stroke-dasharray="18 14"/>
        <!-- street lamp -->
        <line x1="215" y1="196" x2="215" y2="78" stroke="#45504d" stroke-width="5" stroke-linecap="round"/>
        <path d="M215 80 Q222 68 234 74" stroke="#45504d" stroke-width="4" fill="none"/>
        <!-- bus stop -->
        <rect x="282" y="128" width="76" height="58" rx="4" fill="#eef3f1" stroke="#4a5b57" stroke-width="2.5"/>
        <rect x="278" y="122" width="84" height="8" rx="3" fill="#0f6a64"/>
        <rect x="294" y="168" width="52" height="6" rx="2" fill="#9c7a54"/>

        <!-- DEFECT 1: Icicles on roof eaves -->
        <g class="scan-hit" data-def="icicles">
          <circle class="scan-glow" cx="106" cy="76" r="24" fill="#d65736" opacity="0"/>
          <polygon points="88,70 93,92 98,70" fill="#9ad4f2" stroke="#4f89a8" stroke-width="1"/>
          <polygon points="100,70 106,98 112,70" fill="#bce6fa" stroke="#4f89a8" stroke-width="1"/>
          <polygon points="114,70 119,88 124,70" fill="#9ad4f2" stroke="#4f89a8" stroke-width="1"/>
        </g>

        <!-- DEFECT 2: Broken/dark street lamp -->
        <g class="scan-hit" data-def="lamp">
          <circle class="scan-glow" cx="215" cy="78" r="22" fill="#d65736" opacity="0"/>
          <ellipse cx="232" cy="78" rx="11" ry="6" fill="#464d4a" stroke="#222" stroke-width="1.5" transform="rotate(24 232 78)"/>
          <path d="M225 84 L232 94 M236 86 L241 93" stroke="#d65736" stroke-width="2" stroke-linecap="round"/>
        </g>

        <!-- DEFECT 3: Cracked bus stop glass -->
        <g class="scan-hit" data-def="stop">
          <circle class="scan-glow" cx="318" cy="158" r="26" fill="#d65736" opacity="0"/>
          <path d="M302 138 L318 156 L336 144 M318 156 L310 174 M318 156 L334 170 M312 148 L328 156" stroke="#2d3b38" stroke-width="2" fill="none"/>
        </g>

        <!-- DEFECT 4: Overflowing waste container -->
        <g class="scan-hit" data-def="trash">
          <circle class="scan-glow" cx="64" cy="196" r="26" fill="#d65736" opacity="0"/>
          <rect x="44" y="182" width="40" height="32" rx="4" fill="#516640" stroke="#2f3d24" stroke-width="2"/>
          <circle cx="54" cy="179" r="9" fill="#8b6b45"/><circle cx="67" cy="176" r="10" fill="#c47e45"/><circle cx="78" cy="181" r="8" fill="#6f8048"/>
          <rect x="85" y="202" width="14" height="8" rx="2" fill="#d65736" transform="rotate(-14 92 206)"/>
        </g>

        <!-- DEFECT 5: Deep road pothole -->
        <g class="scan-hit" data-def="pothole">
          <circle class="scan-glow" cx="205" cy="248" r="26" fill="#d65736" opacity="0"/>
          <ellipse cx="205" cy="249" rx="26" ry="11" fill="#3b403e" stroke="#252928" stroke-width="2"/>
          <ellipse cx="205" cy="251" rx="18" ry="6" fill="#5a7b8c"/>
        </g>

        <!-- DEFECT 6: Open/shifted manhole -->
        <g class="scan-hit" data-def="manhole">
          <circle class="scan-glow" cx="342" cy="238" r="24" fill="#d65736" opacity="0"/>
          <ellipse cx="338" cy="238" rx="16" ry="8" fill="#1e2422"/>
          <ellipse cx="352" cy="240" rx="14" ry="7" fill="#626966" stroke="#363c3a" stroke-width="2"/>
        </g>

        <g id="scan-marks"></g>
      </svg>
    </div>
    <div class="disp-hint" id="scan-hint">Нажмите на нарушения прямо на панораме (найдено 0 из ${SCAN_DEFECTS.length})</div>
    <div class="scan-list" id="scan-list">${SCAN_DEFECTS.map((d) => `<span class="scan-tag" data-stag="${d.id}">???</span>`).join("")}</div>`;

  const svg = $("#scan-svg") as unknown as SVGSVGElement;
  const marks = $("#scan-marks") as unknown as SVGGElement;
  const hint = $("#scan-hint") as HTMLElement;

  const markFound = (d: ScanDefect) => {
    const ns = "http://www.w3.org/2000/svg";
    const c = document.createElementNS(ns, "circle");
    c.setAttribute("cx", String(d.cx));
    c.setAttribute("cy", String(d.cy));
    c.setAttribute("r", String(d.r));
    c.setAttribute("class", "scan-found-ring");
    marks.appendChild(c);
    const tag = stage().querySelector<HTMLElement>(`[data-stag="${d.id}"]`);
    if (tag) {
      tag.classList.add("found");
      tag.textContent = d.label;
    }
  };

  svg.addEventListener("click", (e) => {
    const hit = (e.target as Element).closest<Element>("[data-def]");
    if (!hit) {
      mistakes++;
      score = Math.max(0, score - 2);
      setScore(score);
      sfx("hit");
      hint.textContent = "Здесь всё в порядке — осмотрите крышу, фонарь, остановку, баки и дорогу";
      return;
    }
    const id = hit.getAttribute("data-def") ?? "";
    const def = SCAN_DEFECTS.find((x) => x.id === id);
    if (!def || found.has(id)) return;
    found.add(id);
    markFound(def);
    score += 12 + Math.floor(left / 5);
    setScore(score);
    sfx("coin");
    hint.textContent = `${def.label} — отвечает: ${def.org}`;
    if (found.size === SCAN_DEFECTS.length) {
      const bonus = left;
      score += bonus;
      setScore(score);
      done(score, `Все 6 нарушений найдены! Бонус за скорость: +${bonus}. Ошибок: ${mistakes}.`);
    }
  });

  setAux(`${left} с`);
  const tick = setInterval(() => {
    left--;
    setAux(`${left} с`);
    if (left <= 0) done(score, `Найдено ${found.size} из ${SCAN_DEFECTS.length} нарушений.`);
  }, 1000);

  cleanup = () => clearInterval(tick);
}

// ---------- 3. Инспектор города: блиц-кейсы ----------

interface CaseQuestion {
  tag: string;
  q: string;
  opts: string[];
  ok: number;
  explain: string;
}

const CASES: CaseQuestion[] = [
  {
    tag: "Дороги и безопасность",
    q: "На городской магистрали образовалась глубокая яма, машины объезжают её по встречной. Кому адресовать обращение?",
    opts: ["МКУ «Управление дорог, инфраструктуры и благоустройства»", "Управляющая компания ближайшего дома", "Региональный оператор по обращению с ТКО"],
    ok: 0,
    explain: "Проезжая часть городских улиц относится к зоне ответственности МКУ «УДИБ».",
  },
  {
    tag: "Персональные данные · 152-ФЗ",
    q: "Вы сфотографировали свалку во дворе, но в кадр чётко попал номер припаркованного авто и прохожий. Как поступить?",
    opts: ["Загрузить как есть — модератор сам исправит", "Скрыть лицо и номер встроенным размытием на шаге фото", "Не прикладывать фото вовсе"],
    ok: 1,
    explain: "По ст. 152.1 ГК РФ и 152-ФЗ узнаваемые лица и номера скрывают до публикации — за это даётся +20 Б.",
  },
  {
    tag: "Зимняя безопасность",
    q: "Над входом в жилой дом нависли крупные сосульки, участок не огорожен. Кто обязан убрать наледь с кровли?",
    opts: ["Департамент транспорта", "Управляющая компания / собственник здания", "Служба наружного освещения"],
    ok: 1,
    explain: "Содержание кровли, козырьков и придомовой территории — прямая обязанность УК или ТСЖ.",
  },
  {
    tag: "Обращения граждан · 59-ФЗ",
    q: "Нужен юридически обязательный официальный ответ от ведомства в срок до 30 дней. Что сделать в приложении?",
    opts: ["Достаточно просто оставить комментарий под точкой", "Нажать «Обращение» — скопировать текст и подать в «Госуслуги. Решаем вместе»", "Создать 5 одинаковых обращений подряд"],
    ok: 1,
    explain: "Карта формирует публичный приоритет, а для обязательного ответа по 59-ФЗ готовит текст для ПОС.",
  },
  {
    tag: "Общественный контроль",
    q: "Как на «Карте городских проблем» подтверждается, что проблема действительно устранена?",
    opts: ["Автоматически через 7 дней", "Три подтверждения «Решено» от жителей или одобренное фото «после»", "Достаточно одного клика любого гостя"],
    ok: 1,
    explain: "Двойная верификация исключает формальные «отписки»: ремонт принимают сами жители или фото «после».",
  },
  {
    tag: "Вывоз отходов",
    q: "Контейнерная площадка во дворе переполнена уже четвёртый день. Кто отвечает за вывоз ТКО?",
    opts: ["Региональный оператор по обращению с ТКО", "МКУ «УДИБ»", "Департамент транспорта"],
    ok: 0,
    explain: "График и качество вывоза твёрдых коммунальных отходов контролирует региональный оператор.",
  },
  {
    tag: "Остановки и транспорт",
    q: "В остановочном павильоне на проспекте разбито стекло, нет расписания. Чья это зона ответственности?",
    opts: ["Управляющая компания соседнего дома", "Департамент транспорта администрации города", "Регоператор ТКО"],
    ok: 1,
    explain: "Остановочные павильоны и транспортная инфраструктура закреплены за департаментом транспорта.",
  },
];

function casesGame(done: (score: number, note?: string) => void): void {
  const deck = CASES.slice().sort(() => Math.random() - 0.5);
  let i = 0;
  let score = 0;
  let locked = false;
  let nextT: ReturnType<typeof setTimeout> | null = null;

  const show = () => {
    const item = deck[i];
    if (!item) {
      done(score, `Верных решений: ${score} из ${deck.length}.`);
      return;
    }
    locked = false;
    setAux(`${i + 1} / ${deck.length}`);
    stage().innerHTML = `<div class="game-card quiz">
      <span class="quiz-tag">${ico("fact_check", "fill")}${esc(item.tag)}</span>
      <h3>${esc(item.q)}</h3>
      <div class="stack" style="width:100%">${item.opts
        .map((o, idx) => `<button type="button" class="btn outline block quiz-opt" data-ok="${idx === item.ok}">${esc(o)}</button>`)
        .join("")}</div>
      <div class="quiz-explain" id="q-exp" hidden></div>
    </div>`;
    stage().querySelectorAll<HTMLButtonElement>(".quiz-opt").forEach((b) =>
      b.addEventListener("click", () => {
        if (locked) return;
        locked = true;
        const ok = b.dataset.ok === "true";
        b.classList.add(ok ? "right" : "wrong");
        if (!ok) stage().querySelector('.quiz-opt[data-ok="true"]')?.classList.add("right");
        const exp = $("#q-exp");
        if (exp) {
          exp.textContent = item.explain;
          exp.hidden = false;
        }
        if (ok) {
          score++;
          setScore(score);
          sfx("coin");
        } else {
          sfx("hit");
          buzz(40);
        }
        nextT = setTimeout(() => {
          i++;
          show();
        }, 1250);
      }),
    );
  };
  show();
  cleanup = () => {
    if (nextT) clearTimeout(nextT);
  };
}
