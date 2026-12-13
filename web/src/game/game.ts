// Civic rewards & patrol layer: urban ranks, real bonuses for discovering city defects,
// partner privileges/coupons, daily quests, 3 urban simulator mini-games and tasteful local secrets.
// Stored on this device; civic XP is derived from the feed itself.
import { distM } from "../domain/format";
import type { Complaint, User } from "../domain/types";
import { ls } from "../state/storage";

export type GameEvent =
  | "weather"
  | "support"
  | "detail"
  | "comment"
  | "game"
  | "heat"
  | "search"
  | "near"
  | "confirm"
  | "share"
  | "quiz5"
  | "create"
  | "blur"
  | "poster";

export interface BonusLogItem {
  id: string;
  label: string;
  pts: number;
  at: number;
}

export interface Coupon {
  id: string;
  perkId: string;
  title: string;
  partner: string;
  code: string;
  at: number;
}

export interface GameState {
  coins: number;
  bonusXp: number;
  /** quest id → day it was claimed (daily) or "story" (one-off). */
  claimed: Record<string, string>;
  owned: string[];
  equipped: { skin: string; pins: string; frame: string; title: string; fx: string };
  eggs: string[];
  best: Record<string, number>;
  earned: { day: string; byGame: Record<string, number> };
  counters: { day: string; n: Partial<Record<GameEvent, number>> };
  streak: { last: string; days: number };
  /** Last level the user has seen celebrated (level-up badge shows once). */
  level: number;
  sound: boolean;
  /** Redeemed city partner coupons. */
  coupons: Coupon[];
  /** Recent city-defect bonus payouts shown to the user. */
  bonusLog: BonusLogItem[];
}

const fresh = (): GameState => ({
  coins: 0,
  bonusXp: 0,
  claimed: {},
  owned: ["skin-classic", "pins-sticker", "frame-none", "fx-confetti"],
  equipped: { skin: "classic", pins: "sticker", frame: "none", title: "", fx: "confetti" },
  eggs: [],
  best: {},
  earned: { day: "", byGame: {} },
  counters: { day: "", n: {} },
  streak: { last: "", days: 0 },
  level: 1,
  sound: true,
  coupons: [],
  bonusLog: [],
});

let st: GameState = { ...fresh(), ...ls.get<Partial<GameState>>("game", {}) };
if (!Array.isArray(st.coupons)) st.coupons = [];
if (!Array.isArray(st.bonusLog)) st.bonusLog = [];

const listeners = new Set<() => void>();

export const game = (): GameState => st;
export function saveGame(): void {
  ls.set("game", st);
  listeners.forEach((f) => f());
}
export function onGameChange(f: () => void): void {
  listeners.add(f);
}
/** Tests and "reset": start over with a clean state. */
export function resetGame(s: Partial<GameState> = {}): void {
  st = { ...fresh(), ...s };
}

export function dayKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// ---------- XP and urban ranks ----------

export const XP_RULES = { complaint: 60, solved: 150, support: 15, confirm: 40, comment: 10 };

/** Civic XP comes from the feed (server truth), plus bonus XP from quests, findings and simulators. */
export function xpOf(u: User | null, list: Complaint[], g: GameState = st): number {
  if (!u) return g.bonusXp;
  const mine = list.filter((c) => c.mine);
  const complaints = Math.max(u.stats.complaints, mine.length);
  const solved = mine.filter((c) => c.status === "resolved" || c.status === "resolved_wait").length;
  const supported = list.filter((c) => c.supportedByMe).length;
  const confirmed = list.filter((c) => c.confirmedByMe).length;
  return (
    complaints * XP_RULES.complaint +
    solved * XP_RULES.solved +
    supported * XP_RULES.support +
    confirmed * XP_RULES.confirm +
    u.stats.comments * XP_RULES.comment +
    g.bonusXp
  );
}

const LEVELS = [0, 100, 250, 500, 900, 1400, 2100, 3000, 4200, 5600];
export const LEVEL_TITLES = [
  "Наблюдатель",
  "Внимательный житель",
  "Хранитель двора",
  "Активист квартала",
  "Инспектор района",
  "Городской патруль",
  "Эксперт среды",
  "Амбассадор Красноярска",
  "Лидер сообщества",
  "Архитектор города",
];

export interface LevelInfo {
  level: number;
  title: string;
  xp: number;
  floor: number;
  next: number | null;
  pct: number;
}

export function levelOf(xp: number): LevelInfo {
  let i = 0;
  while (i + 1 < LEVELS.length && xp >= (LEVELS[i + 1] as number)) i++;
  const floor = LEVELS[i] as number;
  const next = LEVELS[i + 1] ?? null;
  return {
    level: i + 1,
    title: LEVEL_TITLES[i] as string,
    xp,
    floor,
    next,
    pct: next == null ? 100 : Math.round(((xp - floor) / (next - floor)) * 100),
  };
}

// ---------- city defect discovery bonuses ----------

export interface DefectBonusRule {
  id: string;
  icon: string;
  title: string;
  desc: string;
  pts: number;
}

export const DEFECT_BONUS_RULES: DefectBonusRule[] = [
  { id: "pioneer", icon: "travel_explore", title: "Первооткрыватель точки", desc: "Новая проблема в радиусе 250 м, где ещё нет обращений", pts: 45 },
  { id: "critical", icon: "warning", title: "Опасный дефект", desc: "Сосульки, наледь, глубокая яма или открытый люк", pts: 35 },
  { id: "dossier", icon: "photo_library", title: "Полное фотодосье", desc: "От 2 фото и подробное описание (от 30 символов)", pts: 25 },
  { id: "privacy", icon: "blur_on", title: "Защита приватности", desc: "Скрыты лица или номера авто инструментом размытия", pts: 20 },
  { id: "weather", icon: "ac_unit", title: "Погодный рейд", desc: "Находка во время предупреждения о гололёде, морозе или НМУ", pts: 30 },
  { id: "verify", icon: "verified", title: "Народная приёмка", desc: "Фото «после» ремонта (+45 Б) или подтверждение (+25 Б)", pts: 45 },
];

export interface DefectContext {
  category: string;
  lat: number;
  lng: number;
  photosCount: number;
  descriptionLength: number;
  blurredPrivacy?: boolean;
  hasWeatherWarning?: boolean;
  existing: Complaint[];
}

export interface BonusAward {
  total: number;
  items: { label: string; pts: number }[];
}

const CRITICAL_CATS = new Set(["ice", "snow", "road", "yard"]);

/** Computes and pays real-world civic bonuses when a resident reports a city defect. */
export function awardDefectBonus(ctx: DefectContext): BonusAward {
  const items: { label: string; pts: number }[] = [{ label: "Фиксация городской проблемы", pts: 30 }];
  const pioneer = !ctx.existing.some((c) => distM(c, { lat: ctx.lat, lng: ctx.lng }) <= 250);
  if (pioneer) items.push({ label: "Первооткрыватель участка (250 м)", pts: 45 });
  if (CRITICAL_CATS.has(ctx.category)) items.push({ label: "Опасный городской дефект", pts: 35 });
  if (ctx.photosCount >= 2 && ctx.descriptionLength >= 30) items.push({ label: "Подробное фотодосье", pts: 25 });
  if (ctx.blurredPrivacy) items.push({ label: "Защита приватности (152-ФЗ)", pts: 20 });
  if (ctx.hasWeatherWarning) items.push({ label: "Погодный рейд", pts: 30 });

  const subtotal = items.reduce((s, x) => s + x.pts, 0);
  if (st.streak.days >= 3) {
    const extra = Math.round(subtotal * 0.2);
    if (extra > 0) items.push({ label: `Серия ${st.streak.days} дн (+20%)`, pts: extra });
  }
  const total = items.reduce((s, x) => s + x.pts, 0);
  st.coins += total;
  st.bonusXp += Math.round(total * 0.4);
  st.bonusLog = [{ id: `b-${Date.now()}`, label: items.length > 1 ? `Находка: ${items[1]?.label}` : "Фиксация проблемы", pts: total, at: Date.now() }, ...st.bonusLog].slice(0, 12);
  saveGame();
  return { total, items };
}

/** Pays a single civic contribution bonus (support, confirmation, after-photo). */
export function awardCivicBonus(label: string, pts: number): number {
  if (pts <= 0) return 0;
  st.coins += pts;
  st.bonusXp += Math.round(pts * 0.35);
  st.bonusLog = [{ id: `b-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, label, pts, at: Date.now() }, ...st.bonusLog].slice(0, 12);
  saveGame();
  return pts;
}

// ---------- daily quests ----------

export interface Quest {
  id: string;
  icon: string;
  title: string;
  desc: string;
  event: GameEvent;
  goal: number;
  coins: number;
  xp: number;
}

export const DAILY_POOL: Quest[] = [
  { id: "d-weather", icon: "partly_cloudy_day", title: "Синоптик", desc: "Проверьте погоду и качество воздуха", event: "weather", goal: 1, coins: 10, xp: 10 },
  { id: "d-support", icon: "thumb_up", title: "Поддержка соседей", desc: "Нажмите «Я тоже видел» в любой карточке", event: "support", goal: 1, coins: 20, xp: 20 },
  { id: "d-detail", icon: "visibility", title: "Обход карты", desc: "Изучите 3 карточки обращений", event: "detail", goal: 3, coins: 15, xp: 15 },
  { id: "d-comment", icon: "forum", title: "Обратная связь", desc: "Оставьте комментарий с уточнением на месте", event: "comment", goal: 1, coins: 20, xp: 20 },
  { id: "d-game", icon: "support_agent", title: "Тренировка диспетчера", desc: "Пройдите любой урбан-симулятор", event: "game", goal: 1, coins: 15, xp: 15 },
  { id: "d-heat", icon: "local_fire_department", title: "Карта очагов", desc: "Включите тепловую карту проблем", event: "heat", goal: 1, coins: 10, xp: 10 },
  { id: "d-search", icon: "search", title: "Быстрый поиск", desc: "Найдите адрес или обращение через поиск", event: "search", goal: 1, coins: 10, xp: 10 },
  { id: "d-near", icon: "near_me", title: "Мой квартал", desc: "Отсортируйте ленту «Рядом»", event: "near", goal: 1, coins: 10, xp: 10 },
  { id: "d-confirm", icon: "task_alt", title: "Контроль качества", desc: "Подтвердите, решена ли проблема", event: "confirm", goal: 1, coins: 25, xp: 30 },
  { id: "d-share", icon: "share", title: "Привлечь соседей", desc: "Поделитесь обращением или сделайте плакат", event: "share", goal: 1, coins: 15, xp: 15 },
  { id: "d-quiz", icon: "fact_check", title: "Эксперт регламента", desc: "Наберите 5+ в блиц-кейсах «Инспектор города»", event: "quiz5", goal: 1, coins: 25, xp: 25 },
];

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Three quests of the day — the same for everyone on the same date. */
export function dailyQuests(day = dayKey()): Quest[] {
  return DAILY_POOL.map((q) => ({ q, k: hash(day + q.id) }))
    .sort((a, b) => a.k - b.k)
    .slice(0, 3)
    .map((x) => x.q);
}

export function count(e: GameEvent, day = dayKey()): number {
  return st.counters.day === day ? (st.counters.n[e] ?? 0) : 0;
}

/** Records an action; returns the daily quests it has just completed. */
export function track(e: GameEvent, n = 1, day = dayKey()): Quest[] {
  if (st.counters.day !== day) st.counters = { day, n: {} };
  const before = count(e, day);
  st.counters.n[e] = before + n;
  saveGame();
  return dailyQuests(day).filter((q) => q.event === e && before < q.goal && before + n >= q.goal && st.claimed[q.id] !== day);
}

export type QuestStatus = "todo" | "ready" | "claimed";
export function questStatus(q: Quest, day = dayKey()): QuestStatus {
  if (st.claimed[q.id] === day) return "claimed";
  return count(q.event, day) >= q.goal ? "ready" : "todo";
}

export function claimDaily(id: string, day = dayKey()): Quest | null {
  const q = dailyQuests(day).find((x) => x.id === id);
  if (!q || questStatus(q, day) !== "ready") return null;
  st.claimed[q.id] = day;
  st.coins += q.coins;
  st.bonusXp += q.xp;
  saveGame();
  return q;
}

/** Story quests are the achievements: a one-off reward when one is done. */
export const STORY_REWARD = 40;
export function claimStory(achievementId: string, done: boolean): boolean {
  const key = "a-" + achievementId;
  if (!done || st.claimed[key]) return false;
  st.claimed[key] = "story";
  st.coins += STORY_REWARD;
  st.bonusXp += 25;
  saveGame();
  return true;
}

/** First visit of the day: the streak grows (or restarts) and pays min(days, 7) × 5 Б. */
export function checkIn(day = dayKey()): { days: number; coins: number } | null {
  if (st.streak.last === day) return null;
  const y = new Date(day + "T12:00:00");
  y.setDate(y.getDate() - 1);
  const days = st.streak.last === dayKey(y) ? st.streak.days + 1 : 1;
  const coins = Math.min(days, 7) * 5;
  st.streak = { last: day, days };
  st.coins += coins;
  saveGame();
  return { days, coins };
}

// ---------- urban simulator mini-games ----------

export const GAME_DAILY_CAP = 35;
const RATE: Record<string, number> = { dispatch: 0.35, scanner: 0.4, cases: 3 };

/** Points for a finished simulator round, capped per game and day; also stores the best score. */
export function gameReward(gameId: string, score: number, day = dayKey()): { coins: number; best: boolean; capped: boolean } {
  if (st.earned.day !== day) st.earned = { day, byGame: {} };
  const best = score > (st.best[gameId] ?? 0);
  if (best) st.best[gameId] = score;
  const already = st.earned.byGame[gameId] ?? 0;
  const raw = Math.floor(score * (RATE[gameId] ?? 0.4));
  const coins = Math.max(0, Math.min(raw, GAME_DAILY_CAP - already));
  st.earned.byGame[gameId] = already + coins;
  st.coins += coins;
  st.bonusXp += Math.floor(coins / 2);
  saveGame();
  return { coins, best, capped: raw > coins };
}

export const earnedToday = (gameId: string, day = dayKey()): number => (st.earned.day === day ? (st.earned.byGame[gameId] ?? 0) : 0);

// ---------- partner city privileges & coupons ----------

export interface CityPerk {
  id: string;
  icon: string;
  title: string;
  partner: string;
  desc: string;
  price: number;
  prefix: string;
  kind: "coupon" | "cert";
}

export const PERKS: CityPerk[] = [
  { id: "perk-cert", icon: "workspace_premium", title: "Именная благодарность", partner: "Цифровая грамота PNG", desc: "Персональный сертификат с вашим вкладом и рангом — можно скачать", price: 80, prefix: "CERT", kind: "cert" },
  { id: "perk-coffee", icon: "local_cafe", title: "Кофе с собой бесплатно", partner: "Кофейня-партнёр · пилот", desc: "Капучино или американо за активный вклад в чистоту района", price: 120, prefix: "CAFE", kind: "coupon" },
  { id: "perk-transit", icon: "directions_bus", title: "2 поездки на транспорте", partner: "Транспортная карта · пилот", desc: "Компенсация двух поездок по городу Красноярску", price: 150, prefix: "BUS2", kind: "coupon" },
  { id: "perk-park", icon: "park", title: "Скидка 20% в фанпарк", partner: "Активный отдых · пилот", desc: "Скидка на каток, прокат или канатно-кресельную дорогу", price: 180, prefix: "PARK", kind: "coupon" },
  { id: "perk-tree", icon: "forest", title: "Посадка дерева в районе", partner: "Эко-программа · пилот", desc: "Именной вклад в весеннее озеленение вашего района", price: 260, prefix: "TREE", kind: "coupon" },
];

export function redeemPerk(id: string): { status: "ok"; coupon: Coupon; perk: CityPerk } | { status: "poor" | "unknown" } {
  const perk = PERKS.find((x) => x.id === id);
  if (!perk) return { status: "unknown" };
  if (st.coins < perk.price) return { status: "poor" };
  st.coins -= perk.price;
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  const coupon: Coupon = {
    id: `cp-${Date.now()}-${rand}`,
    perkId: perk.id,
    title: perk.title,
    partner: perk.partner,
    code: `KRSK-${perk.prefix}-${rand}`,
    at: Date.now(),
  };
  st.coupons = [coupon, ...st.coupons].slice(0, 20);
  saveGame();
  return { status: "ok", coupon, perk };
}

// ---------- shop (calm cosmetic customization) ----------

export type ItemKind = "skin" | "pins" | "frame" | "title" | "fx";
export interface ShopItem {
  id: string;
  kind: ItemKind;
  value: string;
  name: string;
  desc: string;
  price: number;
  icon: string;
  /** Only a secret finding unlocks it. */
  egg?: string;
}

export const SHOP: ShopItem[] = [
  { id: "skin-classic", kind: "skin", value: "classic", name: "Тёплый Енисей", desc: "Спокойный камень и хвойный", price: 0, icon: "palette" },
  { id: "skin-stolby", kind: "skin", value: "stolby", name: "Столбы", desc: "Таёжный мох и гранит", price: 90, icon: "forest" },
  { id: "skin-ice", kind: "skin", value: "ice", name: "Зимний Енисей", desc: "Морозный воздух и сталь", price: 90, icon: "ac_unit" },
  { id: "skin-neon", kind: "skin", value: "neon", name: "Вечерний проспект", desc: "Глубокий вечерний индиго", price: 120, icon: "dark_mode" },
  { id: "skin-pixel", kind: "skin", value: "pixel", name: "Геометрия", desc: "Чёткие углы (секрет)", price: 0, icon: "grid_view", egg: "konami" },
  { id: "pins-sticker", kind: "pins", value: "sticker", name: "Классические", desc: "Аккуратные капли на карте", price: 0, icon: "location_on" },
  { id: "pins-emoji", kind: "pins", value: "emoji", name: "Символы", desc: "Наглядные пиктограммы", price: 60, icon: "auto_awesome" },
  { id: "pins-pixel", kind: "pins", value: "pixel", name: "Квадраты", desc: "Архитектурные метки", price: 60, icon: "grid_view" },
  { id: "frame-none", kind: "frame", value: "none", name: "Без рамки", desc: "Минимализм", price: 0, icon: "account_circle" },
  { id: "frame-fire", kind: "frame", value: "fire", name: "Терракота", desc: "Тёплый контур аватара", price: 50, icon: "whatshot" },
  { id: "frame-ice", kind: "frame", value: "ice", name: "Речной лёд", desc: "Светлый голубой контур", price: 50, icon: "ac_unit" },
  { id: "frame-rainbow", kind: "frame", value: "rainbow", name: "Сияние", desc: "Двойное свечение", price: 90, icon: "auto_awesome" },
  { id: "frame-gold", kind: "frame", value: "gold", name: "Золотой знак", desc: "Для экспертов района", price: 180, icon: "diamond" },
  { id: "title-patrol", kind: "title", value: "Городской патруль", name: "Городской патруль", desc: "Подпись под ником", price: 50, icon: "military_tech" },
  { id: "title-winter", kind: "title", value: "Зимний инспектор", name: "Зимний инспектор", desc: "Подпись под ником", price: 50, icon: "military_tech" },
  { id: "title-expert", kind: "title", value: "Знаток Красноярска", name: "Знаток Красноярска", desc: "Подпись под ником", price: 70, icon: "military_tech" },
  { id: "title-yenisei", kind: "title", value: "Хранитель Енисея", name: "Хранитель Енисея", desc: "Открывается находкой", price: 0, icon: "verified", egg: "yenisei" },
  { id: "fx-confetti", kind: "fx", value: "confetti", name: "Салют", desc: "Лёгкий эффект за успехи", price: 0, icon: "celebration" },
  { id: "fx-snow", kind: "fx", value: "snow", name: "Снегопад", desc: "Сибирские снежинки", price: 40, icon: "ac_unit" },
];

export const owns = (id: string): boolean => st.owned.includes(id);

export function buy(id: string): "ok" | "owned" | "poor" | "locked" | "unknown" {
  const it = SHOP.find((x) => x.id === id);
  if (!it) return "unknown";
  if (owns(id)) return "owned";
  if (it.egg) return "locked";
  if (st.coins < it.price) return "poor";
  st.coins -= it.price;
  st.owned.push(id);
  saveGame();
  return "ok";
}

export function equip(id: string): boolean {
  const it = SHOP.find((x) => x.id === id);
  if (!it || !owns(id)) return false;
  st.equipped = { ...st.equipped, [it.kind]: it.value };
  saveGame();
  return true;
}

// ---------- local explorer secrets ----------

export interface Egg {
  id: string;
  name: string;
  hint: string;
  coins: number;
  unlocks?: string;
}

export const EGGS: Egg[] = [
  { id: "yenisei", name: "Енисей", hint: "Наберите название главной реки города в поиске", coins: 35, unlocks: "title-yenisei" },
  { id: "siberia", name: "Сибирь", hint: "Название нашего края", coins: 30 },
  { id: "stolby", name: "Столбы", hint: "Главный заповедник Красноярска", coins: 35, unlocks: "skin-stolby" },
  { id: "konami", name: "Код разработчика", hint: "↑ ↑ ↓ ↓ ← → ← → B A", coins: 50, unlocks: "skin-pixel" },
  { id: "logo", name: "Внимательность", hint: "Нажмите на значок уровня 7 раз подряд", coins: 15 },
  { id: "night", name: "Ночной обход", hint: "Откройте приложение после полуночи", coins: 20 },
];

/** Unlocks a local explorer secret once; returns it when new. */
export function unlockEgg(id: string): Egg | null {
  const e = EGGS.find((x) => x.id === id);
  if (!e || st.eggs.includes(id)) return null;
  st.eggs.push(id);
  st.coins += e.coins;
  st.bonusXp += 15;
  if (e.unlocks && !st.owned.includes(e.unlocks)) st.owned.push(e.unlocks);
  saveGame();
  return e;
}

const KONAMI = ["arrowup", "arrowup", "arrowdown", "arrowdown", "arrowleft", "arrowright", "arrowleft", "arrowright", "b", "a"];
const WORDS: [string, string][] = [
  ["сибирь", "siberia"],
  ["енисей", "yenisei"],
  ["столбы", "stolby"],
];

/** Typed text → secret id. `exact` for search boxes so street addresses never trigger accidentally. */
export function eggForText(text: string, exact = false): string | null {
  const t = text.toLowerCase().replace(/ё/g, "е").replace(/\s+/g, " ").trim();
  for (const [w, id] of WORDS) if (t === w || (!exact && t.endsWith(w))) return id;
  return null;
}

export function konamiMatch(keys: string[]): boolean {
  if (keys.length < KONAMI.length) return false;
  const tail = keys.slice(-KONAMI.length).map((k) => (k === "и" ? "b" : k === "ф" ? "a" : k));
  return KONAMI.every((k, i) => tail[i] === k);
}
