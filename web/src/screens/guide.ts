import { CATEGORY_SLA_DAYS } from "../domain/smart";
import { esc, ico } from "../domain/format";
import { S } from "../state/store";
import { bellBtn, topbar } from "./common";

interface GuideStep {
  num: string;
  icon: string;
  title: string;
  text: string;
  note: string;
}

const STEPS: GuideStep[] = [
  {
    num: "01",
    icon: "add_a_photo",
    title: "Сфотографируйте проблему и скройте лишнее",
    text: "Сделайте до 3 фото или выберите из галереи. Если в кадр попали лица прохожих или номера автомобилей, нажмите «Размыть» прямо на шаге загрузки (152-ФЗ).",
    note: "Если на фото есть GPS-метка, сервис сам поставит точку на карте Красноярска.",
  },
  {
    num: "02",
    icon: "location_on",
    title: "Укажите точку и проверьте дубликаты",
    text: "Наведите метку на точное место проблемы, выберите категорию и добавьте короткий заголовок. Перед отправкой система проверит похожие обращения в радиусе 30 метров.",
    note: "Если проблема уже отмечена соседями — просто поддержите её в один клик.",
  },
  {
    num: "03",
    icon: "gavel",
    title: "Подготовьте официальное обращение (59-ФЗ)",
    text: "Откройте карточку обращения и нажмите «Обращение». Сервис автоматически составит юридически корректный текст с адресом, координатами и ответственным ведомством для «Госуслуги. Решаем вместе».",
    note: "По 59-ФЗ ведомство обязано дать официальный ответ в течение 30 календарных дней.",
  },
  {
    num: "04",
    icon: "task_alt",
    title: "Подтвердите выполненный ремонт",
    text: "Когда служба устранит дефект, жители подтверждают результат (нужно 3 подтверждения) либо автор загружает фото «после» — в карточке появится интерактивное сравнение «До / После».",
    note: "Если ремонт сделан некачественно, в статусе «На проверке» можно вернуть обращение кнопкой «Не решено».",
  },
];

const LIFECYCLE: { status: string; label: string; desc: string }[] = [
  { status: "moderation", label: "На проверке", desc: "Модератор проверяет фото, приватность и отсутствие дубликатов (до 24 ч)." },
  { status: "published", label: "Опубликовано", desc: "Проблема видна на карте города, соседи могут её поддержать." },
  { status: "sent", label: "Передано", desc: "Официальное обращение направлено в профильное ведомство или УК." },
  { status: "work", label: "В работе", desc: "Подрядчик или городская служба выполняет ремонт." },
  { status: "resolved_wait", label: "Ждёт проверки", desc: "Заявлено об устранении — жители проверяют качество результата." },
  { status: "resolved", label: "Решено", desc: "Ремонт подтверждён жителями или проверенным фото «после»." },
];

const FAQ: { q: string; a: string }[] = [
  {
    q: "Чем карта отличается от «Госуслуги. Решаем вместе»?",
    a: "Карта делает городские проблемы публичными, собирает поддержку соседей и задаёт приоритеты по районам. Для обязательного официального ответа по 59-ФЗ нажмите «Обращение» — текст скопируется за секунду.",
  },
  {
    q: "Увидят ли другие жители моё имя, телефон или почту?",
    a: "Нет. Публично отображается только выбранный вами никнейм. При загрузке фото метаданные EXIF удаляются автоматически, а лица и номера авто можно замазать встроенным инструментом.",
  },
  {
    q: "Что делать, если проблема срочная (прорыв трубы, открытый люк, угроза жизни)?",
    a: "При авариях не ждите модерации — сразу звоните в службу 005, ЕДДС или 112. Список экстренных номеров Красноярска открывается кнопкой «Службы города».",
  },
  {
    q: "Работает ли сервис без интернета?",
    a: "Да. Карта и загруженные обращения кешируются на устройстве. Если связи нет, новое обращение сохранится как черновик и автоматически отправится при восстановлении сети.",
  },
  {
    q: "Как использовать данные сервиса для аналитики?",
    a: "В разделе «Аналитика» доступны индекс комфорта среды, рейтинг районов, соблюдение сроков SLA и выгрузка обезличенного датасета в CSV и JSON.",
  },
];

export function viewGuide(): string {
  const slaRows = S.cats
    .slice(0, 6)
    .map((c) => {
      const days = CATEGORY_SLA_DAYS[c.id] ?? 10;
      return `<div class="sla-row"><span>${esc(c.name)}</span><span class="sla-days">ориентир до ${days} дн.</span><span class="sla-open">${esc(c.org.split(",")[0] ?? c.org)}</span></div>`;
    })
    .join("");

  return `<div class="screen">
    ${topbar("Инструкция", { backBtn: false, right: `<span class="mobile-only">${bellBtn()}</span>` })}
    <div class="guide-hero">
      <span class="guide-kicker">Памятка жителю Красноярска</span>
      <h2>Как сообщить о проблеме и довести её до ремонта</h2>
      <p>Короткое руководство по работе с картой, защитой данных и официальными обращениями по 59-ФЗ.</p>
      <div class="row wrap" style="margin-top:14px">
        <button class="btn accent" data-go="create">${ico("add_a_photo")}Сообщить о проблеме</button>
        <button class="btn guide-ghost" data-act="services">${ico("call")}Службы 005 / 112</button>
      </div>
    </div>

    <div class="section-title">Порядок действий</div>
    <div class="guide-steps">
      ${STEPS.map(
        (st, idx) => `<article class="guide-step" style="animation-delay:${idx * 55}ms">
          <div class="gs-top">
            <span class="gs-num">${st.num}</span>
            <span class="gs-ico">${ico(st.icon, "fill")}</span>
          </div>
          <h3>${esc(st.title)}</h3>
          <p>${esc(st.text)}</p>
          <div class="gs-note">${ico("lightbulb")}<span>${esc(st.note)}</span></div>
        </article>`,
      ).join("")}
    </div>

    <div class="section-title">Статусы обращения</div>
    <div class="card guide-life">
      ${LIFECYCLE.map(
        (st) => `<div class="gl-row">
          <span class="status st-${st.status}">${esc(st.label)}</span>
          <span class="small muted">${esc(st.desc)}</span>
        </div>`,
      ).join("")}
    </div>

    <div class="section-title">Ориентировочные сроки и ведомства</div>
    <div class="card" style="margin:0 16px;overflow:hidden">${slaRows}</div>

    <div class="section-title">Частые вопросы</div>
    <div class="guide-faq">
      ${FAQ.map(
        (item, i) => `<details class="guide-qa" ${i === 0 ? "open" : ""}>
          <summary>${esc(item.q)}</summary>
          <p>${esc(item.a)}</p>
        </details>`,
      ).join("")}
    </div>

    <div class="section-title">Быстрые переходы</div>
    <div class="list-group">
      <button class="list-row" data-go="stats">${ico("bar_chart")}<span class="grow">Открытая аналитика и выгрузка CSV / JSON</span>${ico("chevron_right")}</button>
      <button class="list-row" data-go="weather">${ico("partly_cloudy_day")}<span class="grow">Погода, воздух и предупреждения НМУ</span>${ico("chevron_right")}</button>
      <button class="list-row" data-go="about">${ico("info")}<span class="grow">Правила публикации и о проекте</span>${ico("chevron_right")}</button>
      <a class="list-row" href="pitch.html" target="_blank" rel="noopener">${ico("open_in_new")}<span class="grow">Презентационная страница проекта</span>${ico("open_in_new")}</a>
    </div>
  </div>`;
}
