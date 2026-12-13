// Pure data and calculations for the startup pitch site (tested in Vitest / Node).

export interface CalcInput {
  cities: number;
  /** Average city contract, thousand ₽ per year. */
  check: number;
  uk: number;
  /** УК subscription, ₽ per month. */
  ukp: number;
}

export interface CalcPreset {
  id: string;
  label: string;
  input: CalcInput;
}

export interface CityConfig {
  id: string;
  name: string;
  region: string;
  pop: string;
  districts: number;
  tier: string;
  ukPotential: string;
  focus: string[];
  bbox: string;
  status: string;
}

/** Use of the 1 M ₽ grant, % of the total (must sum to 100). */
export const FUNDS: { label: string; pct: number; color: string }[] = [
  { label: "B2G-панель для администрации и кабинет УК", pct: 35, color: "var(--lime)" },
  { label: "Пилот: привлечение первых 1 000 жителей", pct: 25, color: "var(--orange)" },
  { label: "Облако в РФ (152-ФЗ) и защита ПДн", pct: 20, color: "var(--blue)" },
  { label: "Роспатент (ЭВМ), Реестр ПО, товарный знак", pct: 10, color: "var(--violet)" },
  { label: "Резерв", pct: 10, color: "var(--sun)" },
];

export const CALC_PRESETS: CalcPreset[] = [
  { id: "pilot", label: "Пилот 2027", input: { cities: 1, check: 960, uk: 30, ukp: 2900 } },
  { id: "siberia", label: "Сибирь 2028", input: { cities: 5, check: 1200, uk: 120, ukp: 2900 } },
  { id: "goal", label: "Цель 2029", input: { cities: 12, check: 1320, uk: 300, ukp: 2900 } },
  { id: "sam10", label: "10% SAM РФ", input: { cities: 17, check: 1320, uk: 900, ukp: 2900 } },
];

export const CITY_CONFIGS: CityConfig[] = [
  {
    id: "krasnoyarsk",
    name: "Красноярск",
    region: "СФО · пилот",
    pop: "1,2 млн",
    districts: 7,
    tier: "2,4 млн ₽/год",
    ukPotential: "~250 УК",
    focus: ["❄️ Снег и наледь", "🧊 Сосульки", "🌫️ Чёрное небо (AQI)", "🕳️ Ямы"],
    bbox: "55.90–56.14° N, 92.60–93.20° E",
    status: "Работает сейчас (MVP)",
  },
  {
    id: "novosibirsk",
    name: "Новосибирск",
    region: "СФО",
    pop: "1,6 млн",
    districts: 10,
    tier: "2,4 млн ₽/год",
    ukPotential: "~350 УК",
    focus: ["🕳️ Дороги и колея", "❄️ Уборка снега", "💡 Освещение", "🚌 Остановки"],
    bbox: "54.80–55.19° N, 82.75–83.16° E",
    status: "Запуск за 3 дня (конфиг)",
  },
  {
    id: "ekb",
    name: "Екатеринбург",
    region: "УрФО",
    pop: "1,5 млн",
    districts: 8,
    tier: "2,4 млн ₽/год",
    ukPotential: "~300 УК",
    focus: ["❄️ Гололёд", "🏘️ Дворы и ЖКХ", "🗑️ Вывоз ТКО", "🌳 Парки"],
    bbox: "56.71–56.97° N, 60.40–60.86° E",
    status: "Запуск за 3 дня (конфиг)",
  },
  {
    id: "kazan",
    name: "Казань",
    region: "ПФО",
    pop: "1,3 млн",
    districts: 7,
    tier: "2,4 млн ₽/год",
    ukPotential: "~220 УК",
    focus: ["🌳 Благоустройство", "🕳️ Тротуары", "💡 Дворовый свет", "🚌 Транспорт"],
    bbox: "55.66–55.92° N, 48.92–49.33° E",
    status: "Запуск за 3 дня (конфиг)",
  },
  {
    id: "sochi",
    name: "Сочи",
    region: "ЮФО",
    pop: "445 тыс.",
    districts: 4,
    tier: "960 тыс. ₽/год",
    ukPotential: "~120 УК",
    focus: ["🌧️ Ливнёвки и подтопления", "🌳 Озеленение", "🗑️ ТКО в сезон", "💡 Набережные"],
    bbox: "43.40–43.95° N, 39.25–40.00° E",
    status: "Запуск за 3 дня (конфиг)",
  },
  {
    id: "vladivostok",
    name: "Владивосток",
    region: "ДФО",
    pop: "590 тыс.",
    districts: 5,
    tier: "960 тыс. ₽/год",
    ukPotential: "~160 УК",
    focus: ["🧊 Ледяной дождь", "🪜 Лестницы и сопки", "🕳️ Дороги", "💡 Освещение"],
    bbox: "43.05–43.28° N, 131.83–132.05° E",
    status: "Запуск за 3 дня (конфиг)",
  },
];

export const nf = (n: number, dec = 0): string =>
  n.toLocaleString("ru-RU", { minimumFractionDigits: dec, maximumFractionDigits: dec });

/** All monetary outputs in ₽ per year (ltvCity = 3-year city contract LTV). */
export function revenue(i: CalcInput): { arr: number; infra: number; margin: number; ltvCity: number } {
  const arr = i.cities * i.check * 1000 + i.uk * i.ukp * 12;
  const infra = i.cities * 60_000 + i.uk * 1_000;
  const ltvCity = i.check * 1000 * 3;
  return { arr, infra, margin: arr > 0 ? (arr - infra) / arr : 0, ltvCity };
}

export function money(rub: number): string {
  if (rub >= 1e9) return `${nf(rub / 1e9, 2)} млрд ₽`;
  if (rub >= 1e6) return `${nf(rub / 1e6, 1)} млн ₽`;
  return `${nf(Math.round(rub / 1e3))} тыс. ₽`;
}
