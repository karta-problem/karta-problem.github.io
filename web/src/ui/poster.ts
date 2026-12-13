// Pure Canvas 2D generators:
// 1. Downloadable PNG poster for a complaint (for house chats / подъезд noticeboards).
// 2. Downloadable personalized PNG gratitude certificate for active citizens.
import { STATUSES } from "../domain/constants";
import { ico, plural } from "../domain/format";
import type { Category, Complaint } from "../domain/types";
import { openModal, toast } from "./dom";

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lineH: number, maxLines: number): number {
  const words = text.split(/\s+/).filter(Boolean);
  let line = "";
  let cy = y;
  let lines = 0;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : (words[i] as string);
    if (ctx.measureText(test).width > maxW && line) {
      lines++;
      if (lines >= maxLines) {
        ctx.fillText(line.slice(0, -1) + "…", x, cy);
        return cy + lineH;
      }
      ctx.fillText(line, x, cy);
      line = words[i] as string;
      cy += lineH;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, cy);
    cy += lineH;
  }
  return cy;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** Deterministic visual verification matrix (decorative code block paired with the exact URL). */
function drawCodeBadge(ctx: CanvasRenderingContext2D, seed: string, x: number, y: number, size: number): void {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  const cells = 11;
  const cell = size / cells;
  ctx.fillStyle = "#ffffff";
  roundRect(ctx, x - 12, y - 12, size + 24, size + 24, 16);
  ctx.fill();
  ctx.fillStyle = "#182320";
  const finder = (gx: number, gy: number) => {
    ctx.fillRect(x + gx * cell, y + gy * cell, cell * 3, cell * 3);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(x + (gx + 0.5) * cell, y + (gy + 0.5) * cell, cell * 2, cell * 2);
    ctx.fillStyle = "#0f6a64";
    ctx.fillRect(x + (gx + 1) * cell, y + (gy + 1) * cell, cell, cell);
    ctx.fillStyle = "#182320";
  };
  finder(0, 0);
  finder(cells - 3, 0);
  finder(0, cells - 3);
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const inFinder = (r < 4 && c < 4) || (r < 4 && c >= cells - 4) || (r >= cells - 4 && c < 4);
      if (inFinder) continue;
      h = Math.imul(h ^ (r * 31 + c * 17), 16777619);
      if ((h >>> 0) % 3 !== 0) ctx.fillRect(x + c * cell + 1, y + r * cell + 1, cell - 2, cell - 2);
    }
  }
}

export function renderComplaintPoster(c: Complaint, k: Category, url: string): string {
  const cv = document.createElement("canvas");
  cv.width = 960;
  cv.height = 1140;
  const ctx = cv.getContext("2d")!;

  // Background
  ctx.fillStyle = "#f5f4ef";
  ctx.fillRect(0, 0, cv.width, cv.height);

  // Top spruce accent band
  ctx.fillStyle = "#0f6a64";
  ctx.fillRect(0, 0, cv.width, 18);

  // Header
  ctx.fillStyle = "#0f6a64";
  ctx.font = "700 26px Manrope, Golos Text, sans-serif";
  ctx.fillText("КАРТА ГОРОДСКИХ ПРОБЛЕМ · КРАСНОЯРСК", 64, 86);

  // Main white card
  ctx.fillStyle = "#ffffff";
  ctx.shadowColor = "rgba(20, 32, 28, 0.08)";
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 12;
  roundRect(ctx, 56, 120, 848, 700, 32);
  ctx.fill();
  ctx.shadowColor = "transparent";

  // Category & status pills
  ctx.fillStyle = k.color;
  roundRect(ctx, 96, 162, 16, 44, 8);
  ctx.fill();
  ctx.fillStyle = "#52615c";
  ctx.font = "700 24px Golos Text, sans-serif";
  ctx.fillText(`${k.name}  ·  ${STATUSES[c.status].name}`, 128, 193);

  // Title
  ctx.fillStyle = "#182320";
  ctx.font = "800 46px Manrope, Golos Text, sans-serif";
  let y = wrapText(ctx, c.title, 96, 276, 768, 58, 3);

  // Description
  if (c.description) {
    ctx.fillStyle = "#52615c";
    ctx.font = "400 26px Golos Text, sans-serif";
    y = wrapText(ctx, c.description, 96, y + 18, 768, 38, 3);
  }

  // Location & org block
  const infoY = Math.max(y + 28, 520);
  ctx.fillStyle = "#f5f4ef";
  roundRect(ctx, 96, infoY, 768, 150, 22);
  ctx.fill();
  ctx.fillStyle = "#182320";
  ctx.font = "700 26px Golos Text, sans-serif";
  ctx.fillText(`Адрес: ${c.address}`, 124, infoY + 48);
  ctx.fillStyle = "#52615c";
  ctx.font = "500 22px Golos Text, sans-serif";
  ctx.fillText(`${c.district || "Красноярск"} · ${c.lat.toFixed(5)}, ${c.lng.toFixed(5)}`, 124, infoY + 86);
  wrapText(ctx, `Ответственная служба: ${k.org}`, 124, infoY + 122, 712, 28, 1);

  // Support counter strip
  ctx.fillStyle = "#e4f2f0";
  roundRect(ctx, 96, 700, 768, 86, 20);
  ctx.fill();
  ctx.fillStyle = "#0f6a64";
  ctx.font = "800 42px Manrope, sans-serif";
  ctx.fillText(String(c.supports), 128, 757);
  ctx.fillStyle = "#182320";
  ctx.font = "600 24px Golos Text, sans-serif";
  ctx.fillText(
    `${plural(c.supports, "житель уже поддержал", "жителя уже поддержали", "жителей уже поддержали")} — нажмите «Я тоже видел»`,
    220,
    752,
  );

  // Footer CTA card
  ctx.fillStyle = "#182320";
  roundRect(ctx, 56, 856, 848, 228, 32);
  ctx.fill();
  drawCodeBadge(ctx, c.id + url, 98, 898, 144);
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 32px Manrope, sans-serif";
  ctx.fillText("Поддержите обращение дома", 282, 926);
  ctx.fillStyle = "#b8c9c4";
  ctx.font = "400 22px Golos Text, sans-serif";
  wrapText(ctx, "Чем больше жителей подтвердит проблему, тем выше её приоритет на карте города.", 282, 968, 580, 30, 2);
  ctx.fillStyle = "#7be0d6";
  ctx.font = "600 20px ui-monospace, monospace";
  wrapText(ctx, url.replace(/^https?:\/\//, ""), 282, 1046, 580, 26, 1);

  return cv.toDataURL("image/png");
}

export function openPosterModal(c: Complaint, k: Category, url: string): void {
  const dataUrl = renderComplaintPoster(c, k, url);
  openModal(
    `<div class="row" style="justify-content:space-between"><h3 style="margin:0">Плакат для чата или подъезда</h3><button type="button" class="icon-btn" data-act="closemodal" aria-label="Закрыть">${ico("close")}</button></div>
    <p class="small muted" style="margin:-6px 0 0">Сохраните карточку и отправьте в чат дома — чем больше соседей поддержит, тем выше приоритет на карте.</p>
    <div class="poster-preview"><img src="${dataUrl}" alt="Карточка обращения для печати и чата"></div>
    <div class="row">
      <button type="button" class="btn outline grow" id="poster-copy">${ico("content_copy")}Скопировать ссылку</button>
      <a class="btn primary grow" href="${dataUrl}" download="kgp-${c.id}.png">${ico("download")}Скачать PNG</a>
    </div>`,
    { wide: true },
  );
  document.getElementById("poster-copy")?.addEventListener("click", () => {
    void navigator.clipboard?.writeText(url).then(() => toast("Ссылка скопирована"));
  });
}

/** Generates and downloads a personalized PNG citizen gratitude certificate. */
export function downloadCertificate(opts: { nick: string; rank: string; level: number; complaints: number; solved: number; points: number }): void {
  const cv = document.createElement("canvas");
  cv.width = 1200;
  cv.height = 850;
  const ctx = cv.getContext("2d")!;

  ctx.fillStyle = "#f5f4ef";
  ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.strokeStyle = "#0f6a64";
  ctx.lineWidth = 10;
  roundRect(ctx, 36, 36, cv.width - 72, cv.height - 72, 28);
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  roundRect(ctx, 62, 62, cv.width - 124, cv.height - 124, 22);
  ctx.fill();

  ctx.fillStyle = "#0f6a64";
  ctx.font = "700 22px Manrope, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("КАРТА ГОРОДСКИХ ПРОБЛЕМ · КРАСНОЯРСК", 600, 148);

  ctx.fillStyle = "#182320";
  ctx.font = "800 54px Manrope, sans-serif";
  ctx.fillText("БЛАГОДАРНОСТЬ", 600, 232);

  ctx.fillStyle = "#52615c";
  ctx.font = "500 24px Golos Text, sans-serif";
  ctx.fillText("за активный вклад в развитие комфортной городской среды вручается", 600, 290);

  ctx.fillStyle = "#0f6a64";
  ctx.font = "800 56px Manrope, sans-serif";
  ctx.fillText(opts.nick, 600, 384);

  ctx.fillStyle = "#d65736";
  ctx.font = "700 26px Golos Text, sans-serif";
  ctx.fillText(`${opts.rank} · Уровень ${opts.level}`, 600, 434);

  // Stats strip
  const boxes = [
    [String(opts.complaints), "обращений"],
    [String(opts.solved), "решено"],
    [String(opts.points), "баллов города"],
  ];
  boxes.forEach(([v, l], i) => {
    const bx = 220 + i * 265;
    ctx.fillStyle = "#f5f4ef";
    roundRect(ctx, bx, 495, 230, 130, 20);
    ctx.fill();
    ctx.fillStyle = "#182320";
    ctx.font = "800 44px Manrope, sans-serif";
    ctx.fillText(v as string, bx + 115, 558);
    ctx.fillStyle = "#52615c";
    ctx.font = "500 20px Golos Text, sans-serif";
    ctx.fillText(l as string, bx + 115, 598);
  });

  ctx.fillStyle = "#808f8a";
  ctx.font = "500 19px Golos Text, sans-serif";
  ctx.fillText(`Выдано ${new Date().toLocaleDateString("ru-RU")} · Общественная инициатива жителей Красноярска`, 600, 720);

  const a = document.createElement("a");
  a.href = cv.toDataURL("image/png");
  a.download = `kgp-certificate-${opts.nick.replace(/[^\p{L}\p{N}_-]/gu, "_")}.png`;
  a.click();
  toast("Именная благодарность сохранена");
}
