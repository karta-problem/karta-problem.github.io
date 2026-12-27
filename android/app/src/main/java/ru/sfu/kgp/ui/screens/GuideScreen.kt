package ru.sfu.kgp.ui.screens

import android.content.Intent
import android.net.Uri
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import ru.sfu.kgp.domain.Status
import ru.sfu.kgp.ui.BellIconBtn
import ru.sfu.kgp.ui.BtnKind
import ru.sfu.kgp.ui.KBtn
import ru.sfu.kgp.ui.KCard
import ru.sfu.kgp.ui.ListGroup
import ru.sfu.kgp.ui.ListRow
import ru.sfu.kgp.ui.MainViewModel
import ru.sfu.kgp.ui.SectionTitle
import ru.sfu.kgp.ui.StatusChip
import ru.sfu.kgp.ui.Sym
import ru.sfu.kgp.ui.TopBar
import ru.sfu.kgp.ui.UiState
import ru.sfu.kgp.ui.theme.LocalKgp
import ru.sfu.kgp.ui.theme.Unbounded

private data class GuideStep(
    val num: String,
    val glyph: String,
    val title: String,
    val text: String,
    val note: String,
)

private data class LifeRow(val status: Status, val desc: String)

private data class FaqItem(val q: String, val a: String)

private data class CityService(val phone: String, val display: String, val title: String, val desc: String)

private val GUIDE_STEPS = listOf(
    GuideStep(
        "01",
        "add_a_photo",
        "Сфотографируйте проблему без лишнего",
        "Сделайте до 3 фото или выберите из галереи. При отправке служебные метаданные EXIF удаляются автоматически (152-ФЗ); не снимайте лица прохожих и номера машин.",
        "Если на фото есть GPS-метка, приложение само поставит точку на карте Красноярска.",
    ),
    GuideStep(
        "02",
        "location_on",
        "Укажите точку и проверьте дубликаты",
        "Наведите метку на точное место дефекта, выберите категорию и напишите короткий заголовок. Перед отправкой система проверит похожие обращения в радиусе 30 метров.",
        "Если соседи уже отметили проблему — просто поддержите её кнопкой «Я тоже видел».",
    ),
    GuideStep(
        "03",
        "gavel",
        "Подготовьте официальное обращение (59-ФЗ)",
        "Откройте карточку и нажмите «Обращение 59-ФЗ». Приложение соберёт готовый текст с адресом, районом, координатами и ведомством для портала «Госуслуги. Решаем вместе».",
        "По 59-ФЗ ведомство обязано дать официальный ответ в течение 30 календарных дней.",
    ),
    GuideStep(
        "04",
        "task_alt",
        "Подтвердите выполненный ремонт",
        "Когда службы устранят дефект, закрыть карточку можно только тремя подтверждениями жителей либо проверенным фото «после» от автора.",
        "Если ремонт сделан некачественно, в статусе проверки нажмите «Не решено».",
    ),
)

private val LIFECYCLE = listOf(
    LifeRow(Status.MODERATION, "Модератор проверяет фото, приватность и отсутствие дубликатов (до 24 ч)."),
    LifeRow(Status.PUBLISHED, "Проблема видна на карте города, соседи могут поддержать её в один клик."),
    LifeRow(Status.SENT, "Официальное обращение направлено в профильное ведомство или УК."),
    LifeRow(Status.WORK, "Подрядчик или городская служба выполняет ремонт."),
    LifeRow(Status.RESOLVED_WAIT, "Заявлено об устранении — жители проверяют качество результата."),
    LifeRow(Status.RESOLVED, "Ремонт подтверждён жителями или одобренным фото «после»."),
)

private val CATEGORY_SLA = mapOf(
    "ice" to 1,
    "snow" to 2,
    "trash" to 2,
    "light" to 3,
    "transit" to 3,
    "yard" to 5,
    "road" to 7,
    "green" to 10,
    "other" to 10,
)

private val FAQ_ITEMS = listOf(
    FaqItem(
        "Чем карта отличается от «Госуслуги. Решаем вместе»?",
        "Карта делает проблемы Красноярска публичными, собирает поддержку соседей и задаёт приоритеты по районам. Для обязательного ответа по 59-ФЗ нажмите «Обращение 59-ФЗ» — готовый текст скопируется за секунду.",
    ),
    FaqItem(
        "Увидят ли другие жители моё имя, телефон или почту?",
        "Нет. Публично отображается только выбранный вами никнейм. При загрузке фотографий EXIF-метаданные очищаются автоматически.",
    ),
    FaqItem(
        "Что делать при срочной аварии (прорыв трубы, открытый люк)?",
        "При угрозе жизни или аварии не ждите модерации — сразу звоните в службу 005 или 112 через кнопку «Службы 005 / 112».",
    ),
    FaqItem(
        "Работает ли приложение без интернета?",
        "Да. Карта и лента сохраняются в локальной базе Room. Если связи нет, заявка сохранится как черновик и автоматически отправится через WorkManager при появлении сети.",
    ),
)

private val EMERGENCY_SERVICES = listOf(
    CityService("005", "005", "Служба 005 (ЕДДС Красноярска)", "ЖКХ, отключения воды и света, открытые люки, аварии на дорогах"),
    CityService("112", "112", "Единый номер экстренных служб", "Угроза жизни, пожар, ДТП с пострадавшими, экстренная помощь"),
    CityService("+73912279414", "227-94-14", "Департамент горхозяйства", "Дороги, уборка улиц, освещение и благоустройство Красноярска"),
    CityService("+73912268591", "226-85-91", "Дежурная часть ГИБДД", "Аварийно-опасные ямы, неработающие светофоры, перекрытия"),
)

@Composable
fun EmergencyServicesDialog(onDismiss: () -> Unit) {
    val k = LocalKgp.current
    val context = LocalContext.current
    AlertDialog(
        onDismissRequest = onDismiss,
        title = {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Sym("call", color = k.accent, fill = true)
                Text("Службы Красноярска", fontWeight = FontWeight.SemiBold)
            }
        },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.testTag("services-dialog")) {
                Text("При срочных авариях, открытых люках и угрозе жизни звоните напрямую — без ожидания модерации.", fontSize = 13.sp, color = k.fg2)
                EMERGENCY_SERVICES.forEach { svc ->
                    Row(
                        Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(14.dp))
                            .background(k.surface2)
                            .clickable(role = Role.Button) {
                                runCatching { context.startActivity(Intent(Intent.ACTION_DIAL, Uri.parse("tel:${svc.phone}"))) }
                            }
                            .padding(horizontal = 12.dp, vertical = 10.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        Box(
                            Modifier.clip(RoundedCornerShape(10.dp)).background(k.primary).padding(horizontal = 10.dp, vertical = 6.dp),
                            contentAlignment = Alignment.Center,
                        ) {
                            Text(svc.display, color = k.onPrimary, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                        }
                        Column(Modifier.weight(1f)) {
                            Text(svc.title, fontWeight = FontWeight.SemiBold, fontSize = 13.sp, color = k.fg)
                            Text(svc.desc, fontSize = 11.sp, color = k.fg2, lineHeight = 15.sp)
                        }
                        Sym("call", size = 18.sp, color = k.primary)
                    }
                }
            }
        },
        confirmButton = { KBtn("Закрыть", onDismiss, kind = BtnKind.TONAL) },
    )
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun GuideScreen(
    s: UiState,
    vm: MainViewModel,
    onNotif: () -> Unit,
    onStats: () -> Unit,
    onWeather: () -> Unit,
    onAbout: () -> Unit,
) {
    val k = LocalKgp.current
    var showServices by rememberSaveable { mutableStateOf(false) }
    var openFaq by rememberSaveable { mutableIntStateOf(0) }

    Column(
        Modifier
            .fillMaxSize()
            .background(k.bg)
            .verticalScroll(rememberScrollState())
            .padding(bottom = 104.dp)
            .testTag("guide-screen"),
    ) {
        TopBar("Инструкция", actions = { BellIconBtn(s.unread, onNotif) })

        // Hero card matching live web #/guide
        Column(
            Modifier
                .padding(horizontal = 16.dp, vertical = 4.dp)
                .fillMaxWidth()
                .clip(RoundedCornerShape(22.dp))
                .background(Brush.linearGradient(listOf(Color(0xFF0E2B2A), Color(0xFF131B1C))))
                .padding(20.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Text(
                "ПАМЯТКА ЖИТЕЛЮ КРАСНОЯРСКА",
                fontSize = 11.sp,
                fontWeight = FontWeight.Bold,
                color = Color(0xFF5EEAD4),
                letterSpacing = 0.8.sp,
                modifier = Modifier.clip(RoundedCornerShape(8.dp)).background(Color(0x242CB5AC)).padding(horizontal = 8.dp, vertical = 4.dp),
            )
            Text(
                "Как сообщить о проблеме и довести её до ремонта",
                fontFamily = Unbounded,
                fontSize = 19.sp,
                lineHeight = 25.sp,
                color = Color.White,
                modifier = Modifier.semantics { heading() },
            )
            Text(
                "Короткое руководство по работе с картой, защитой персональных данных и официальными обращениями по 59-ФЗ.",
                fontSize = 13.sp,
                lineHeight = 19.sp,
                color = Color(0xFFCBD5D4),
            )
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(top = 4.dp)) {
                KBtn("Сообщить о проблеме", { vm.requestCreate() }, kind = BtnKind.ACCENT, icon = "add_a_photo", modifier = Modifier.testTag("guide-create"))
                Row(
                    Modifier
                        .clip(RoundedCornerShape(14.dp))
                        .background(Color(0x26FFFFFF))
                        .border(1.dp, Color(0x33FFFFFF), RoundedCornerShape(14.dp))
                        .clickable(role = Role.Button) { showServices = true }
                        .padding(horizontal = 16.dp, vertical = 13.dp)
                        .testTag("guide-services"),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Sym("call", size = 18.sp, color = Color.White)
                    Text("Службы 005 / 112", color = Color.White, fontWeight = FontWeight.SemiBold, fontSize = 14.sp)
                }
            }
        }

        SectionTitle("Порядок действий")
        Column(Modifier.padding(horizontal = 16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            GUIDE_STEPS.forEach { st ->
                KCard(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                            Box(
                                Modifier.clip(RoundedCornerShape(8.dp)).background(if (k.dark) k.primary else Color(0xFF162220)).padding(horizontal = 9.dp, vertical = 4.dp),
                            ) {
                                Text(st.num, fontFamily = Unbounded, fontSize = 12.sp, color = if (k.dark) k.onPrimary else Color.White)
                            }
                            Box(
                                Modifier.size(36.dp).clip(RoundedCornerShape(10.dp)).background(k.primarySoft),
                                contentAlignment = Alignment.Center,
                            ) {
                                Sym(st.glyph, size = 20.sp, color = k.primary, fill = true)
                            }
                        }
                        Text(st.title, fontWeight = FontWeight.SemiBold, fontSize = 15.sp, color = k.fg)
                        Text(st.text, fontSize = 13.sp, lineHeight = 19.sp, color = k.fg2)
                        Row(
                            Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(k.surface2).padding(10.dp),
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            verticalAlignment = Alignment.Top,
                        ) {
                            Sym("lightbulb", size = 16.sp, color = k.primary)
                            Text(st.note, fontSize = 12.sp, lineHeight = 17.sp, color = k.fg2, modifier = Modifier.weight(1f))
                        }
                    }
                }
            }
        }

        SectionTitle("Статусы обращения")
        KCard(Modifier.padding(horizontal = 16.dp).fillMaxWidth()) {
            Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                LIFECYCLE.forEach { item ->
                    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        StatusChip(item.status)
                        Text(item.desc, fontSize = 12.sp, color = k.fg2, lineHeight = 17.sp)
                    }
                }
            }
        }

        SectionTitle("Ориентировочные сроки и ведомства")
        KCard(Modifier.padding(horizontal = 16.dp).fillMaxWidth()) {
            Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                s.cats.take(7).forEachIndexed { idx, cat ->
                    val days = CATEGORY_SLA[cat.id] ?: 10
                    Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                            Text(cat.name, fontWeight = FontWeight.SemiBold, fontSize = 13.sp, color = k.fg, modifier = Modifier.weight(1f))
                            Text(
                                "до $days дн.",
                                fontSize = 12.sp,
                                fontWeight = FontWeight.SemiBold,
                                color = k.primary,
                                modifier = Modifier.clip(RoundedCornerShape(6.dp)).background(k.primarySoft).padding(horizontal = 8.dp, vertical = 2.dp),
                            )
                        }
                        Text(cat.org, fontSize = 12.sp, color = k.fg2)
                    }
                    if (idx < minOf(6, s.cats.lastIndex)) Box(Modifier.fillMaxWidth().height(1.dp).background(k.line))
                }
            }
        }

        SectionTitle("Частые вопросы")
        Column(Modifier.padding(horizontal = 16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            FAQ_ITEMS.forEachIndexed { idx, item ->
                val expanded = openFaq == idx
                KCard(Modifier.fillMaxWidth()) {
                    Column(
                        Modifier
                            .fillMaxWidth()
                            .clickable(role = Role.Button) { openFaq = if (expanded) -1 else idx }
                            .padding(14.dp),
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Text(item.q, fontWeight = FontWeight.SemiBold, fontSize = 14.sp, color = k.fg, modifier = Modifier.weight(1f))
                            Sym(if (expanded) "keyboard_arrow_up" else "keyboard_arrow_down", size = 20.sp, color = k.fg2)
                        }
                        AnimatedVisibility(visible = expanded) {
                            Text(item.a, fontSize = 13.sp, lineHeight = 19.sp, color = k.fg2, modifier = Modifier.padding(top = 8.dp))
                        }
                    }
                }
            }
        }

        SectionTitle("Быстрые переходы")
        ListGroup {
            ListRow("bar_chart", "Открытая аналитика по районам", chevron = true, onClick = onStats)
            ListRow("partly_cloudy_day", "Погода, воздух и предупреждения НМУ", chevron = true, onClick = onWeather)
            ListRow("info", "О приложении и правила публикации", chevron = true, onClick = onAbout)
        }
        Spacer(Modifier.height(12.dp))
    }

    if (showServices) EmergencyServicesDialog { showServices = false }
}
