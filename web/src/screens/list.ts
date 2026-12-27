import { DISTRICTS } from "../domain/constants";
import { esc, ico, plural } from "../domain/format";
import { activeFilterCount, filtered, S } from "../state/store";
import { bellBtn, itemHtml, offlineBanner, skeletonList, topbar } from "./common";

const SORTS: [typeof S.filter.sort, string, string][] = [
  ["new", "schedule", "Новые"],
  ["urgent", "priority_high", "Срочные"],
  ["near", "near_me", "Рядом"],
  ["popular", "trending_up", "Популярные"],
];

export function viewList(): string {
  const f = S.filter;
  const districts = [...new Set([...DISTRICTS, ...S.complaints.map((c) => c.district).filter(Boolean)])].sort((a, b) => a.localeCompare(b, "ru"));
  return `<div class="screen">
    ${topbar("Обращения", {
      backBtn: false,
      right: `<button class="icon-btn mobile-only" data-act="palette" aria-label="Быстрый поиск (Ctrl+K)" title="Быстрый поиск">${ico("search")}</button><span class="mobile-only">${bellBtn()}</span>`,
    })}
    ${offlineBanner()}
    <div class="pad"><input class="input" id="search" type="search" placeholder="Поиск по адресу, району или проблеме" value="${esc(S.search)}" aria-label="Поиск"></div>
    <div class="row" style="overflow-x:auto;padding:12px 16px 4px;scrollbar-width:none">
      ${([["open", "Актуальные"], ["resolved", "Решённые"], ["all", "Все"]] as const).map(([k, t]) => `<button class="chip ${f.status === k ? "on" : ""}" data-status="${k}" aria-pressed="${f.status === k}">${t}</button>`).join("")}
      <button class="chip ${f.mine ? "on" : ""}" data-mine="1" aria-pressed="${f.mine}">${ico("person")}Мои</button>
      ${S.cats.map((c) => `<button class="chip ${f.cats.has(c.id) ? "on" : ""}" data-cat="${c.id}" aria-pressed="${f.cats.has(c.id)}">${ico(c.icon)}${esc(c.name)}</button>`).join("")}
    </div>
    <div class="row filter-selects pad">
      <label class="select-wrap grow">${ico("location_city")}<select id="f-district" aria-label="Район"><option value="">Все районы</option>${districts.map((d) => `<option ${f.district === d ? "selected" : ""}>${esc(d)}</option>`).join("")}</select></label>
      <label class="select-wrap grow">${ico("date_range")}<select id="f-period" aria-label="Период"><option value="all" ${f.period === "all" ? "selected" : ""}>За всё время</option><option value="7" ${f.period === "7" ? "selected" : ""}>За 7 дней</option><option value="30" ${f.period === "30" ? "selected" : ""}>За 30 дней</option></select></label>
    </div>
    <div class="row pad" style="margin-top:4px"><div class="seg" role="group" aria-label="Сортировка">${SORTS.map(([k, i, t]) => `<button data-sort="${k}" aria-pressed="${f.sort === k}">${ico(i)}${t}</button>`).join("")}</div></div>
    <div id="list-results">${listResults()}</div>
  </div>`;
}

export function listResults(): string {
  if (S.loading && !S.complaints.length) return skeletonList();
  const items = filtered();
  const activeF = activeFilterCount();
  const order = {
    new: "сначала новые",
    urgent: "сначала самые срочные",
    near: S.origin ? "сначала ближайшие" : "сначала новые (местоположение неизвестно)",
    popular: "сначала самые поддержанные",
  }[S.filter.sort];
  return `<div class="row pad" style="margin:10px 0 8px;justify-content:space-between;flex-wrap:wrap">
      <span class="small muted">${items.length} ${plural(items.length, "обращение", "обращения", "обращений")} · ${order}</span>
      ${activeF > 0 ? `<button class="btn text" data-act="resetfilters" style="min-height:30px;font-size:13px;padding:0 8px">${ico("restart_alt")}Сбросить (${activeF})</button>` : ""}
    </div>
    ${items.length ? `<div class="c-list">${items.map(itemHtml).join("")}</div>` : `<div class="empty">${ico("search_off")}<p>Ничего не найдено. Сбросьте фильтры или сообщите о новой проблеме.</p><button class="btn tonal" data-act="resetfilters">Сбросить фильтры</button></div>`}`;
}
