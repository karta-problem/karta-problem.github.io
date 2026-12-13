import { DAY, OPEN_STATUSES } from "./constants";
import { distM, type LatLng } from "./format";
import type { Complaint, Filter, Stats, User } from "./types";
import type { WeatherData } from "./weather";

/**
 * Category suggestion from the title/description (word stems). Used as a hint on the description step:
 * "Похоже на «Снег и наледь» — выбрать?". Returns null when nothing matches clearly.
 */
const STEMS: [string, string[]][] = [
  ["ice", ["сосул", "кровл", "крыш", "наледь на крыш", "снег с крыш", "свес"]],
  ["snow", ["снег", "сугроб", "наледь", "гололёд", "гололед", "скольз", "лёд", "лед ", "не чищ", "неубран", "не убран", "уборк снег"]],
  ["light", ["фонар", "освещ", "свет", "лампа", "темно", "не горит", "не горят"]],
  ["trash", ["мусор", "свалк", "контейнер", "отход", "бак", "грязь", "покрышк", "хлам"]],
  ["road", ["яма", "ямы", "асфальт", "дорог", "колея", "выбоин", "бордюр", "тротуар разруш", "провал"]],
  ["transit", ["остановк", "автобус", "трамва", "троллейбус", "маршрут", "павильон"]],
  ["yard", ["двор", "детск", "площадк", "люк", "подъезд", "ограждени", "забор", "парковк во двор"]],
  ["green", ["дерев", "скамей", "лавочк", "газон", "клумб", "парк", "сквер", "кустарн", "аллея"]],
];

export function suggestCategory(text: string): string | null {
  const t = " " + text.toLowerCase().replace(/ё/g, "е") + " ";
  let best: string | null = null;
  let bestScore = 0;
  for (const [cat, stems] of STEMS) {
    const score = stems.reduce((a, s) => a + (t.includes(s.replace(/ё/g, "е")) ? s.length : 0), 0);
    if (score > bestScore) {
      best = cat;
      bestScore = score;
    }
  }
  return bestScore >= 3 ? best : null;
}

/** Target municipal reaction norm (SLA) per category, in calendar days. */
export const CATEGORY_SLA_DAYS: Record<string, number> = {
  ice: 1,
  snow: 2,
  trash: 2,
  light: 3,
  yard: 5,
  transit: 5,
  road: 10,
  green: 10,
  other: 14,
};

const SAFETY_WEIGHT: Record<string, number> = {
  ice: 42,
  yard: 32,
  snow: 30,
  road: 28,
  light: 26,
  transit: 24,
  trash: 20,
  green: 14,
  other: 12,
};

export interface PriorityInfo {
  score: number;
  level: "critical" | "high" | "normal";
  label: string;
  reason: string;
  weatherBoost: boolean;
  slaDays: number;
}

/**
 * Transparent urgency index (0–100) for residents and city dispatchers.
 * Combines category safety risk, resident support count, days unresolved and live winter weather.
 */
export function priorityOf(c: Complaint, weather?: WeatherData | null, now = Date.now()): PriorityInfo {
  const slaDays = CATEGORY_SLA_DAYS[c.category] ?? 10;
  if (!OPEN_STATUSES.includes(c.status) && c.status !== "moderation") {
    return { score: 0, level: "normal", label: "Закрыто", reason: "Обращение не требует выезда", weatherBoost: false, slaDays };
  }
  const base = SAFETY_WEIGHT[c.category] ?? 16;
  const supportPts = Math.min(34, Math.round(Math.log2(c.supports + 1) * 6.5));
  const ageDays = Math.max(0, (now - c.createdAt) / DAY);
  const agePts = Math.min(18, Math.round((ageDays / Math.max(1, slaDays)) * 9));
  const temp = weather?.current.temperature_2m;
  const winterHazard = (c.category === "ice" || c.category === "snow") && temp != null && temp <= 1;
  const weatherPts = winterHazard ? 14 : 0;
  const hazardText = /люк|провал|сосул|лед|лёд|голол|оскол|дети|детск/i.test(`${c.title} ${c.description}`) ? 8 : 0;
  const score = Math.min(100, base + supportPts + agePts + weatherPts + hazardText);
  const level: PriorityInfo["level"] = score >= 74 ? "critical" : score >= 52 ? "high" : "normal";
  const label = level === "critical" ? "Срочно" : level === "high" ? "Высокий приоритет" : "Плановый";
  const parts: string[] = [];
  if (c.supports >= 20) parts.push(`${c.supports} поддержек соседей`);
  if (winterHazard) parts.push("усилено погодой (≤ +1 °C)");
  if (ageDays > slaDays) parts.push(`дольше норматива (${slaDays} дн)`);
  if (!parts.length) parts.push(`ориентир реакции — до ${slaDays} дн`);
  return { score, level, label, reason: parts.join(" · "), weatherBoost: winterHazard, slaDays };
}

/** List order: newest, nearest to the user, most supported, or most urgent. */
export function sortComplaints(list: Complaint[], sort: Filter["sort"], origin: LatLng | null, weather?: WeatherData | null): Complaint[] {
  const out = list.slice();
  if (sort === "near" && origin) out.sort((a, b) => distM(a, origin) - distM(b, origin));
  else if (sort === "popular") out.sort((a, b) => b.supports - a.supports || b.createdAt - a.createdAt);
  else if (sort === "urgent") out.sort((a, b) => priorityOf(b, weather).score - priorityOf(a, weather).score || b.supports - a.supports);
  else out.sort((a, b) => b.createdAt - a.createdAt);
  return out;
}

export interface ComfortIndex {
  score: number;
  label: string;
  openCritical: number;
}

/** Transparent urban environment comfort score (0–100) derived from current city stats. */
export function cityComfortIndex(st: Stats, all: Complaint[], weather?: WeatherData | null): ComfortIndex {
  const open = all.filter((c) => OPEN_STATUSES.includes(c.status));
  const openCritical = open.filter((c) => priorityOf(c, weather).level === "critical").length;
  const resolvedShare = st.total ? st.resolved / st.total : 0;
  const inWorkShare = st.open ? open.filter((c) => c.status === "work" || c.status === "resolved_wait").length / st.open : 1;
  const raw = 48 + resolvedShare * 36 + inWorkShare * 16 - Math.min(24, openCritical * 4);
  const score = Math.max(15, Math.min(98, Math.round(raw)));
  const label = score >= 75 ? "Комфортная среда" : score >= 55 ? "Требует внимания" : "Высокая нагрузка";
  return { score, label, openCritical };
}

export interface EmergencyService {
  name: string;
  phone: string;
  tel: string;
  desc: string;
  icon: string;
}

/** Verified municipal & dispatch contacts for Krasnoyarsk residents. */
export const EMERGENCY_SERVICES: EmergencyService[] = [
  { name: "Служба 005 (диспетчерская)", phone: "005", tel: "tel:005", desc: "Аварии ЖКХ, свет, отопление, вода, открытые люки", icon: "call" },
  { name: "ЕДДС Красноярска", phone: "+7 (391) 223-85-05", tel: "tel:+73912238505", desc: "Круглосуточная единая дежурно-диспетчерская служба", icon: "support_agent" },
  { name: "УДИБ (дороги и благоустройство)", phone: "+7 (391) 217-98-20", tel: "tel:+73912179820", desc: "Ямы на проезжей части, уборка снега, светофоры", icon: "add_road" },
  { name: "Дежурная часть ГИБДД", phone: "+7 (391) 226-85-91", tel: "tel:+73912268591", desc: "Опасные участки дорог, ДТП, неработающие светофоры", icon: "traffic" },
];

export function fmtDistance(m: number): string {
  if (m < 1000) return `${Math.max(10, Math.round(m / 10) * 10)} м`;
  return `${(m / 1000).toFixed(m < 10_000 ? 1 : 0).replace(".", ",")} км`;
}

export interface Achievement {
  id: string;
  icon: string;
  title: string;
  desc: string;
  progress: number;
  goal: number;
  done: boolean;
}

/** Resident achievements (gamification from the TZ "directions of development"), computed on the client. */
export function achievements(u: User, all: Complaint[]): Achievement[] {
  const mine = all.filter((c) => c.mine);
  const winter = mine.filter((c) => c.category === "snow" || c.category === "ice").length;
  const resolvedTouched = all.filter((c) => c.status === "resolved" && (c.mine || c.supportedByMe)).length;
  const districts = new Set(mine.map((c) => c.district).filter(Boolean)).size;
  const a = (id: string, icon: string, title: string, desc: string, progress: number, goal: number): Achievement => ({
    id, icon, title, desc, progress: Math.min(progress, goal), goal, done: progress >= goal,
  });
  return [
    a("first", "flag", "Первый шаг", "Отправить первое обращение", Math.max(u.stats.complaints, mine.length), 1),
    a("active", "verified", "Активный житель", "5 обращений о проблемах города", Math.max(u.stats.complaints, mine.length), 5),
    a("neighbour", "groups", "Добрый сосед", "Поддержать 10 обращений других жителей", u.stats.supported, 10),
    a("checker", "task_alt", "Контролёр", "Подтвердить решение 3 проблем", u.stats.confirmed, 3),
    a("result", "check_circle", "Есть результат", "Дождаться решения проблемы, которую вы создали или поддержали", resolvedTouched, 1),
    a("winter", "ac_unit", "Зимний патруль", "Сообщить о 3 случаях снега, наледи или сосулек", winter, 3),
    a("voice", "forum", "Голос района", "Оставить 5 комментариев в обсуждениях", u.stats.comments, 5),
    a("explorer", "location_city", "Знаток города", "Обращения в 2 разных районах", districts, 2),
  ];
}

/** Nearest open complaint for a point ("рядом с вами"), for hints and notifications. */
export function nearest(list: Complaint[], p: LatLng): { c: Complaint; d: number } | null {
  let best: { c: Complaint; d: number } | null = null;
  for (const c of list) {
    const d = distM(c, p);
    if (!best || d < best.d) best = { c, d };
  }
  return best;
}
