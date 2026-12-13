import { esc, fmtDate, ico, plural } from "../domain/format";
import { achievements } from "../domain/smart";
import {
  count,
  dailyQuests,
  DEFECT_BONUS_RULES,
  earnedToday,
  EGGS,
  game,
  GAME_DAILY_CAP,
  levelOf,
  owns,
  PERKS,
  questStatus,
  SHOP,
  STORY_REWARD,
  xpOf,
  type ItemKind,
} from "../game/game";
import { MINIGAMES } from "../game/minigames";
import { S, user } from "../state/store";
import { bellBtn, topbar } from "./common";

const KIND_TITLES: [ItemKind, string][] = [
  ["skin", "Темы оформления"],
  ["pins", "Стиль меток на карте"],
  ["frame", "Контур аватара"],
  ["title", "Статус под ником"],
  ["fx", "Эффекты"],
];

export function currentLevel() {
  return levelOf(xpOf(user(), S.complaints));
}

export function viewQuests(): string {
  const g = game();
  const u = user();
  const lv = currentLevel();
  const quests = dailyQuests();
  const ach = u ? achievements(u, S.complaints) : [];
  const hour = new Date().getHours();
  const greet = hour < 5 ? "Ночной обход" : hour < 12 ? "Доброе утро" : hour < 18 ? "Городской патруль" : "Вечерний обход";

  return `<div class="screen">${topbar("Бонусы и патруль", { backBtn: false, right: bellBtn() })}
    <div class="lvl-card">
      <button class="lvl-big" data-act="lvltap" aria-label="Уровень ${lv.level}"><small>УРОВЕНЬ</small><b class="num">${lv.level}</b></button>
      <div class="grow" style="position:relative;z-index:1">
        <span class="tiny lvl-greet">${greet}</span>
        <b class="lvl-title">${esc(lv.title)}</b>
        <div class="xp-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${lv.pct}" aria-label="Опыт до следующего уровня"><i style="width:${lv.pct}%"></i></div>
        <span class="tiny">${lv.next == null ? `${lv.xp} XP · максимальный ранг` : `${lv.xp} / ${lv.next} XP`}</span>
      </div>
    </div>

    <div class="wallet">
      <div class="coin-box"><span class="coin">${ico("stars", "fill")}</span><div><b class="num" id="coins">${g.coins}</b><div>${plural(g.coins, "балл", "балла", "баллов")}</div></div></div>
      <div class="coin-box streak"><span class="coin">${ico("local_fire_department", "fill")}</span><div><b class="num">${g.streak.days}</b><div>${plural(g.streak.days, "день", "дня", "дней")} подряд</div></div></div>
      <button class="coin-box snd" data-act="sound" aria-pressed="${g.sound}" aria-label="Звуки">${ico(g.sound ? "volume_up" : "volume_off")}<span>${g.sound ? "звук" : "тихо"}</span></button>
    </div>

    ${u ? "" : `<div class="mode-banner" style="margin-top:12px">${ico("info")}<span>Баллы за реальные находки и опыт начисляются после входа. Симуляторы доступны и гостям.</span><button class="btn text" data-act="login">Войти</button></div>`}

    <div class="section-title">Бонусы за находки в городе</div>
    <p class="pad small muted" style="margin:-4px 0 10px">Сообщайте о реальных дефектах — система автоматически суммирует бонусы за пользу городу${g.streak.days >= 3 ? " (+20% за серию дней)" : ""}.</p>
    <div class="bonus-rules">${DEFECT_BONUS_RULES.map(
      (r) => `<div class="bonus-rule"><div class="br-top"><span class="br-ico">${ico(r.icon, "fill")}</span><span class="br-pts num">+${r.pts} Б</span></div><b>${esc(r.title)}</b><span>${esc(r.desc)}</span></div>`,
    ).join("")}</div>

    ${
      g.bonusLog.length
        ? `<div class="section-title">Последние начисления</div>
        <div class="bonus-log">${g.bonusLog
          .slice(0, 5)
          .map((b) => `<div class="bonus-log-row"><span class="grow">${esc(b.label)}<div class="tiny muted">${fmtDate(b.at)}</div></span><b class="num">+${b.pts} Б</b></div>`)
          .join("")}</div>`
        : ""
    }

    <div class="section-title">Задания дня <span class="count num">${quests.filter((q) => questStatus(q) === "claimed").length}/3</span></div>
    <div class="quests">${quests
      .map((q) => {
        const st = questStatus(q);
        const n = Math.min(count(q.event), q.goal);
        return `<div class="quest ${st}">
          <span class="q-ico">${ico(q.icon, "fill")}</span>
          <div class="grow"><b>${esc(q.title)}</b><span class="small muted">${esc(q.desc)}</span>
            <div class="q-progress"><i style="width:${(n / q.goal) * 100}%"></i></div></div>
          ${st === "claimed" ? `<span class="q-done">${ico("check")}</span>` : st === "ready" ? `<button class="btn tonal q-btn" data-act="claim" data-id="${q.id}">+${q.coins} Б</button>` : `<span class="q-reward num">${n}/${q.goal}<small>+${q.coins} Б</small></span>`}
        </div>`;
      })
      .join("")}</div>

    <div class="section-title">Урбан-симуляторы</div>
    <div class="games">${MINIGAMES.map(
      (m, i) => `<button class="game-tile t${i}" data-act="play" data-id="${m.id}">
        <span class="gt-ico">${ico(m.icon, "fill")}</span>
        <div class="grow"><b>${esc(m.name)}</b><span class="small">${esc(m.tagline)}</span></div>
        <span class="gt-meta"><span>Рекорд <span class="num">${g.best[m.id] ?? 0}</span></span><span class="gt-cap num">${earnedToday(m.id)}/${GAME_DAILY_CAP} Б</span></span>
      </button>`,
    ).join("")}</div>

    <div class="section-title">Привилегии города</div>
    <p class="pad small muted" style="margin:-4px 0 10px">Обменивайте баллы на именную грамоту или партнёрские купоны (пилотная программа лояльности).</p>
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

    <div class="section-title">Оформление профиля и карты</div>
    ${KIND_TITLES.map(
      ([kind, title]) => `<div class="shop-kind">${esc(title)}</div>
      <div class="shop">${SHOP.filter((it) => it.kind === kind)
        .map((it) => {
          const own = owns(it.id);
          const on = (g.equipped as Record<string, string>)[it.kind] === it.value;
          const locked = !!it.egg && !own;
          return `<div class="shop-item ${on ? "on" : ""} ${locked ? "locked" : ""}">
            <span class="si-ico">${ico(locked ? "lock" : it.icon, "fill")}</span>
            <b>${esc(locked ? "Секрет" : it.name)}</b><span class="tiny muted">${esc(locked ? "Откроется находкой" : it.desc)}</span>
            ${on ? `<span class="si-tag">активно</span>` : own ? `<button class="btn outline si-btn" data-act="equip" data-id="${it.id}">Применить</button>` : locked ? `<span class="si-tag lock">скрыто</span>` : `<button class="btn tonal si-btn" data-act="buy" data-id="${it.id}" ${g.coins < it.price ? "disabled" : ""}>${it.price} Б</button>`}
          </div>`;
        })
        .join("")}</div>`,
    ).join("")}

    <div class="section-title">Находки исследователя <span class="count num">${g.eggs.length}/${EGGS.length}</span></div>
    <div class="eggs">${EGGS.map((e) => {
      const found = g.eggs.includes(e.id);
      return `<div class="egg ${found ? "found" : ""}">${ico(found ? "verified" : "help", found ? "fill" : "")}<b>${esc(found ? e.name : "Не найдено")}</b><span class="tiny muted">${esc(e.hint)}</span></div>`;
    }).join("")}</div>
    <p class="pad hint" style="margin-top:12px">Прогресс и баллы хранятся локально на устройстве и не влияют на модерацию обращений.</p>
  </div>`;
}
