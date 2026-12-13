// Client-side photo anonymization editor (Ф-18, 152-ФЗ / ст. 152.1 ГК РФ):
// lets the resident pixelate faces and car license plates directly on a Canvas before uploading.
import { ico } from "../domain/format";
import { closeModal, openModal } from "./dom";

/** Pixelates a circular brush region on a 2D canvas context. */
function mosaicBrush(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number, block: number): void {
  const x0 = Math.max(0, Math.floor((cx - radius) / block) * block);
  const y0 = Math.max(0, Math.floor((cy - radius) / block) * block);
  const x1 = Math.min(ctx.canvas.width, Math.ceil((cx + radius) / block) * block);
  const y1 = Math.min(ctx.canvas.height, Math.ceil((cy + radius) / block) * block);
  if (x1 <= x0 || y1 <= y0) return;
  const img = ctx.getImageData(x0, y0, x1 - x0, y1 - y0);
  const data = img.data;
  const w = img.width;
  const h = img.height;
  for (let by = 0; by < h; by += block) {
    for (let bx = 0; bx < w; bx += block) {
      const mx = x0 + bx + block / 2;
      const my = y0 + by + block / 2;
      if ((mx - cx) ** 2 + (my - cy) ** 2 > radius * radius) continue;
      let r = 0,
        g = 0,
        b = 0,
        n = 0;
      const ey = Math.min(h, by + block);
      const ex = Math.min(w, bx + block);
      for (let py = by; py < ey; py++) {
        for (let px = bx; px < ex; px++) {
          const o = (py * w + px) * 4;
          r += data[o] ?? 0;
          g += data[o + 1] ?? 0;
          b += data[o + 2] ?? 0;
          n++;
        }
      }
      if (!n) continue;
      r = Math.round(r / n);
      g = Math.round(g / n);
      b = Math.round(b / n);
      for (let py = by; py < ey; py++) {
        for (let px = bx; px < ex; px++) {
          const o = (py * w + px) * 4;
          data[o] = r;
          data[o + 1] = g;
          data[o + 2] = b;
        }
      }
    }
  }
  ctx.putImageData(img, x0, y0);
}

export function openBlurEditor(srcUrl: string, onSave: (blob: Blob, previewUrl: string) => void): void {
  openModal(
    `<h3>Скрыть лица и номера</h3>
    <p class="small muted" style="margin:-6px 0 0">Проведите пальцем или мышью по лицам прохожих и номерам машин — область скроется мозаикой ещё до отправки (152-ФЗ).</p>
    <div class="blur-wrap"><canvas id="blur-cv" aria-label="Редактор размытия фото"></canvas></div>
    <div class="blur-tools">
      <div class="seg" role="group" aria-label="Размер кисти">
        <button type="button" data-bsize="18" aria-pressed="false">Малая</button>
        <button type="button" data-bsize="30" aria-pressed="true">Средняя</button>
        <button type="button" data-bsize="46" aria-pressed="false">Крупная</button>
      </div>
      <div class="row">
        <button type="button" class="btn outline" id="blur-undo" disabled style="min-height:38px;padding:0 12px">${ico("undo")}Отменить</button>
        <button type="button" class="btn text" id="blur-reset" style="min-height:38px">Сбросить</button>
      </div>
    </div>
    <div class="row">
      <button type="button" class="btn outline grow" data-act="closemodal">Отмена</button>
      <button type="button" class="btn primary grow" id="blur-save">${ico("check")}Сохранить фото</button>
    </div>`,
    { wide: true },
  );

  const cv = document.getElementById("blur-cv") as HTMLCanvasElement | null;
  const undoBtn = document.getElementById("blur-undo") as HTMLButtonElement | null;
  const resetBtn = document.getElementById("blur-reset") as HTMLButtonElement | null;
  const saveBtn = document.getElementById("blur-save") as HTMLButtonElement | null;
  if (!cv) return;
  const ctx = cv.getContext("2d", { willReadFrequently: true });
  if (!ctx) return;

  let brush = 30;
  let drawing = false;
  let original: ImageData | null = null;
  const history: ImageData[] = [];

  const syncUndo = () => {
    if (undoBtn) undoBtn.disabled = history.length === 0;
  };

  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    const maxW = 960;
    const scale = Math.min(1, maxW / Math.max(1, img.naturalWidth));
    cv.width = Math.max(1, Math.round(img.naturalWidth * scale));
    cv.height = Math.max(1, Math.round(img.naturalHeight * scale));
    ctx.drawImage(img, 0, 0, cv.width, cv.height);
    original = ctx.getImageData(0, 0, cv.width, cv.height);
  };
  img.src = srcUrl;

  const point = (e: PointerEvent) => {
    const r = cv.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / Math.max(1, r.width)) * cv.width,
      y: ((e.clientY - r.top) / Math.max(1, r.height)) * cv.height,
    };
  };

  const blockFor = () => Math.max(8, Math.round(cv.width / 55));

  cv.addEventListener("pointerdown", (e) => {
    if (!original) return;
    drawing = true;
    cv.setPointerCapture(e.pointerId);
    history.push(ctx.getImageData(0, 0, cv.width, cv.height));
    if (history.length > 15) history.shift();
    syncUndo();
    const p = point(e);
    const scale = cv.width / Math.max(1, cv.getBoundingClientRect().width);
    mosaicBrush(ctx, p.x, p.y, brush * scale, blockFor());
  });
  cv.addEventListener("pointermove", (e) => {
    if (!drawing) return;
    const p = point(e);
    const scale = cv.width / Math.max(1, cv.getBoundingClientRect().width);
    mosaicBrush(ctx, p.x, p.y, brush * scale, blockFor());
  });
  const stop = () => {
    drawing = false;
  };
  cv.addEventListener("pointerup", stop);
  cv.addEventListener("pointercancel", stop);

  document.querySelectorAll<HTMLButtonElement>("[data-bsize]").forEach((b) =>
    b.addEventListener("click", () => {
      brush = Number(b.dataset.bsize || 30);
      document.querySelectorAll<HTMLButtonElement>("[data-bsize]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    }),
  );

  undoBtn?.addEventListener("click", () => {
    const prev = history.pop();
    if (prev) ctx.putImageData(prev, 0, 0);
    syncUndo();
  });

  resetBtn?.addEventListener("click", () => {
    if (!original) return;
    history.length = 0;
    ctx.putImageData(original, 0, 0);
    syncUndo();
  });

  saveBtn?.addEventListener("click", () => {
    cv.toBlob(
      (blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        closeModal();
        onSave(blob, url);
      },
      "image/jpeg",
      0.86,
    );
  });
}
