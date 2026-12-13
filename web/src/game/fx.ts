// Refined visual and sound micro-effects: soft geometric confetti, gentle chimes, snowfall and Yenisei wave.
import { esc } from "../domain/format";
import { $ } from "../ui/dom";
import { game } from "./game";

const reduced = (): boolean => matchMedia("(prefers-reduced-motion: reduce)").matches;
const root = (): HTMLElement | null => $("#fx-root");

// ---------- gentle WebAudio chimes ----------

let audio: AudioContext | null = null;
function tone(freq: number, at: number, dur: number, type: OscillatorType = "sine", vol = 0.045): void {
  if (!audio) return;
  const o = audio.createOscillator();
  const g = audio.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, audio.currentTime + at);
  g.gain.setValueAtTime(0.0001, audio.currentTime + at);
  g.gain.linearRampToValueAtTime(vol, audio.currentTime + at + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + at + dur);
  o.connect(g).connect(audio.destination);
  o.start(audio.currentTime + at);
  o.stop(audio.currentTime + at + dur + 0.02);
}

export type Sfx = "coin" | "hit" | "level" | "fanfare" | "tap" | "lose";
export function sfx(kind: Sfx): void {
  if (!game().sound) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") void audio.resume();
  } catch {
    return;
  }
  const seq: Record<Sfx, [number, number, number, OscillatorType?][]> = {
    coin: [[784, 0, 0.09, "sine"], [1046.5, 0.07, 0.16, "triangle"]],
    tap: [[587, 0, 0.045, "sine"]],
    hit: [[220, 0, 0.14, "triangle"], [165, 0.06, 0.18, "triangle"]],
    lose: [[392, 0, 0.14, "sine"], [330, 0.14, 0.16, "sine"], [293.6, 0.28, 0.24, "sine"]],
    level: [[523.2, 0, 0.1, "triangle"], [659.2, 0.09, 0.1, "triangle"], [784, 0.18, 0.12, "triangle"], [1046.5, 0.28, 0.28, "sine"]],
    fanfare: [[523.2, 0, 0.12, "triangle"], [659.2, 0.12, 0.12, "triangle"], [784, 0.24, 0.14, "triangle"], [1046.5, 0.38, 0.36, "sine"]],
  };
  seq[kind].forEach(([f, at, d, t]) => tone(f, at, d, t ?? "sine"));
}

export function buzz(ms: number | number[] = 20): void {
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* not supported */
  }
}

// ---------- particles ----------

interface P {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  vr: number;
  s: number;
  c: string;
  ch?: string;
}

const COLORS = ["#0f6a64", "#33b5aa", "#d65736", "#e6a93c", "#3a78c2", "#68b38c"];

/** Clean geometric confetti or snowflakes. */
export function confetti(kind = game().equipped.fx, emoji?: string[]): void {
  const host = root();
  if (!host || reduced()) return;
  const cv = document.createElement("canvas");
  cv.className = "fx-canvas";
  host.appendChild(cv);
  const dpr = Math.min(2, devicePixelRatio || 1);
  const W = (cv.width = innerWidth * dpr);
  const H = (cv.height = innerHeight * dpr);
  const g = cv.getContext("2d");
  if (!g) return cv.remove();
  const chars = emoji ?? (kind === "snow" ? ["❄", "❅"] : undefined);
  const ps: P[] = Array.from({ length: chars ? 44 : 96 }, () => ({
    x: W / 2 + (Math.random() - 0.5) * W * 0.28,
    y: H * 0.52,
    vx: (Math.random() - 0.5) * 18 * dpr,
    vy: -(10 + Math.random() * 14) * dpr,
    r: Math.random() * 6,
    vr: (Math.random() - 0.5) * 0.3,
    s: (5 + Math.random() * 6) * dpr,
    c: COLORS[Math.floor(Math.random() * COLORS.length)] as string,
    ch: chars?.[Math.floor(Math.random() * chars.length)],
  }));
  let t = 0;
  const step = () => {
    t++;
    g.clearRect(0, 0, W, H);
    const alpha = t > 90 ? Math.max(0, 1 - (t - 90) / 40) : 1;
    g.globalAlpha = alpha;
    for (const p of ps) {
      p.vy += 0.45 * dpr;
      p.vx *= 0.985;
      p.x += p.vx;
      p.y += p.vy;
      p.r += p.vr;
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.r);
      if (p.ch) {
        g.font = `${p.s * 2.2}px serif`;
        g.fillText(p.ch, 0, 0);
      } else {
        g.fillStyle = p.c;
        g.beginPath();
        g.roundRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.66, p.s * 0.2);
        g.fill();
      }
      g.restore();
    }
    if (t < 130) requestAnimationFrame(step);
    else cv.remove();
  };
  requestAnimationFrame(step);
}

/** Gentle snowfall across the screen (the "Сибирь" finding). */
export function snowfall(seconds = 10): void {
  const host = root();
  if (!host || reduced()) return;
  const cv = document.createElement("canvas");
  cv.className = "fx-canvas";
  host.appendChild(cv);
  const W = (cv.width = innerWidth);
  const H = (cv.height = innerHeight);
  const g = cv.getContext("2d");
  if (!g) return cv.remove();
  const fl = Array.from({ length: 90 }, () => ({
    x: Math.random() * W,
    y: Math.random() * -H,
    r: 1.5 + Math.random() * 3,
    v: 0.6 + Math.random() * 1.4,
    d: Math.random() * 6,
  }));
  const end = performance.now() + seconds * 1000;
  const step = (now: number) => {
    g.clearRect(0, 0, W, H);
    g.fillStyle = "rgba(255,255,255,.88)";
    for (const f of fl) {
      f.y += f.v;
      f.x += Math.sin((f.y + f.d * 40) / 40) * 0.5;
      if (f.y > H && now < end) f.y = -10;
      g.beginPath();
      g.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      g.fill();
    }
    if (now < end + 3000) requestAnimationFrame(step);
    else cv.remove();
  };
  requestAnimationFrame(step);
}

// ---------- floating badges and clean overlays ----------

/** "+25 Б" pill rising smoothly from the bottom. */
export function floatSticker(text: string, tone: "xp" | "coin" | "egg" = "xp"): void {
  const host = root();
  if (!host || reduced()) return;
  const el = document.createElement("div");
  el.className = `fx-float ${tone}`;
  el.textContent = text;
  el.style.left = `${44 + (Math.random() - 0.5) * 18}%`;
  host.appendChild(el);
  setTimeout(() => el.remove(), 1550);
}

function overlay(cls: string, html: string, ms: number): void {
  const host = root();
  if (!host) return;
  const el = document.createElement("div");
  el.className = `fx-over ${cls}`;
  el.innerHTML = html;
  const kill = () => {
    el.classList.add("out");
    setTimeout(() => el.remove(), 260);
  };
  el.addEventListener("click", kill);
  host.appendChild(el);
  setTimeout(kill, ms);
}

export function wave(): void {
  sfx("coin");
  overlay("wave", `<div class="wave-line"></div><div class="lu-stamp"><small>Находка · Енисей</small><b>+35 Б</b><span>Открыт статус «Хранитель Енисея»</span></div>`, 2400);
}

export function levelUp(level: number, title: string): void {
  sfx("level");
  confetti();
  overlay("levelup", `<div class="lu-stamp"><small>Новый уровень</small><b>${level}</b><span>${esc(title)}</span></div>`, 2400);
}

export function eggFound(name: string, coins: number): void {
  sfx("fanfare");
  confetti();
  overlay("egg", `<div class="lu-stamp egg"><small>Находка исследователя</small><b>${esc(name)}</b><span>+${coins} Б на счёт</span></div>`, 2300);
}
