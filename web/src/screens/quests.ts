import { esc, fmtDate, ico, plural } from "../domain/format";
import { achievements } from "../domain/smart";
import {
  DEFECT_BONUS_RULES,
  game,
  levelOf,
  PERKS,
  STORY_REWARD,
  xpOf,
} from "../game/game";
import { S, user } from "../state/store";
import { topbar } from "./common";

export function currentLevel() {
  return levelOf(xpOf(user(), S.complaints));
}

/** Streamlined civic contribution & rewards view (reachable from Profile without arcade clutter). */
export function viewQuests(): string {
  const g = game();
  const u = user();
  const lv = currentLevel();
  const ach = u ? achievements(u, S.complaints) : [];

  return `<div class="screen">${topbar("Мой вклад и поощрения")}
    <div class="lvl-card">
      <div class="lvl-big" aria-label="Уровень ${lv.level}"><small>СТАТУС</small><b class="num">${lv.level}</b></div>
      <div class="grow" style="position:relative;z-index:1">
        <span class="tiny lvl-greet">Гражданский вклад</span>
        <b class="lvl-title">${esc(lv.title)}</b>
        <div class="xp-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${lv.pct}" aria-label="Прогресс до следующего уровня"><i style="width:${lv.pct}%"></i></div>
        <span class="tiny">${lv.next == null ? `${lv.xp} баллов опыта · максимальный статус` : `${lv.xp} / ${lv.next} до следующего статуса`}</span>
      </div>
    </div>

    <div class="wallet wallet-clean">
      <div class="coin-box"><span class="coin">${ico("stars", "fill")}</span><div><b class="num" id="coins">${g.coins}</b><div>${plural(g.coins, "балл", "балла", "баллов")}</div></div></div>
      <div class="coin-box streak"><span class="coin">${ico("local_fire_department", "fill")}</span><div><b class="num">${g.streak.days}</b><div>${plural(g.streak.days, "день", "дня", "дней")} активности</div></div></div>
    </div>

    ${u ? "" : `<div class="mode-banner" style="margin-top:12px">${ico("info")}<span>Войдите, чтобы учитывать ваш вклад и получать именную грамоту или городские поощрения.</span><button class="btn text" data-act="login">Войти</button></div>`}

    <div class="section-title">За что начисляются баллы</div>
    <p class="pad small muted" style="margin:-4px 0 10px">Система поощряет качественные обращения, защиту приватности (152-ФЗ) и подтверждение ремонта.</p>
    <div class="bonus-rules">${DEFECT_BONUS_RULES.map(
      (r) => `<div class="bonus-rule"><div class="br-top"><span class="br-ico">${ico(r.icon, "fill")}</span><span class="br-pts num">+${r.pts} Б</span></div><b>${esc(r.title)}</b><span>${esc(r.desc)}</span></div>`,
    ).join("")}</div>

    ${
      g.bonusLog.length
        ? `<div class="section-title">История начислений</div>
        <div class="bonus-log">${g.bonusLog
          .slice(0, 5)
          .map((b) => `<div class="bonus-log-row"><span class="grow">${esc(b.label)}<div class="tiny muted">${fmtDate(b.at)}</div></span><b class="num">+${b.pts} Б</b></div>`)
          .join("")}</div>`
        : ""
    }

    <div class="section-title">Городские поощрения</div>
    <p class="pad small muted" style="margin:-4px 0 10px">Обменивайте баллы на именную грамоту активного жителя или пилотные партнёрские купоны.</p>
    <div class="perks">${PERKS.map(
      (p) => `<div class="perk-card">
        <div class="pk-head"><span class="pk-ico">${ico(p.icon, "fill")}</span><span class="pk-partner">${esc(p.partner)}</span></div>
        <b>${esc(p.title)}</b>
        <span class="tiny muted">${esc(p.desc)}</span>
        <button class="btn tonal si-btn" data-act="redeem" data-id="${p.id}" ${g.coins < p.price ? "disabled" : ""}>${p.price} Б</button>
      </div>`,
    ).join("")}</div>

    ${
      g.coupons.length
        ? `<div class="section-title">Мои купоны <span class="count num">${g.coupons.length}</span></div>
        <div class="coupons">${g.coupons
          .slice(0, 6)
          .map(
            (cp) => `<div class="coupon-row">
              <div class="grow"><b>${esc(cp.title)}</b><div class="tiny muted">${esc(cp.partner)} · ${fmtDate(cp.at)}</div></div>
              <code>${esc(cp.code)}</code>
              <button class="icon-btn" data-act="copycoupon" data-code="${esc(cp.code)}" aria-label="Скопировать промокод" style="width:36px;height:36px">${ico("content_copy")}</button>
            </div>`,
          )
          .join("")}</div>`
        : ""
    }

    ${
      u
        ? `<div class="section-title">Достижения вклада <span class="count num">${ach.filter((a) => g.claimed["a-" + a.id]).length}/${ach.length}</span></div>
    <div class="quests">${ach
      .map((a) => {
        const claimed = !!g.claimed["a-" + a.id];
        return `<div class="quest ${claimed ? "claimed" : a.done ? "ready" : "todo"}">
          <span class="q-ico">${ico(a.icon, "fill")}</span>
          <div class="grow"><b>${esc(a.title)}</b><span class="small muted">${esc(a.desc)}</span><div class="q-progress"><i style="width:${(a.progress / a.goal) * 100}%"></i></div></div>
          ${claimed ? `<span class="q-done">${ico("check")}</span>` : a.done ? `<button class="btn tonal q-btn" data-act="claimstory" data-id="${a.id}">+${STORY_REWARD} Б</button>` : `<span class="q-reward num">${a.progress}/${a.goal}</span>`}
        </div>`;
      })
      .join("")}</div>`
        : ""
    }

    <p class="pad hint" style="margin-top:12px">Баллы хранятся локально на устройстве и никак не влияют на порядок рассмотрения и модерацию обращений.</p>
  </div>`;
}
