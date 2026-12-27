package ru.sfu.kgp.ui

import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil3.compose.SubcomposeAsyncImage
import ru.sfu.kgp.domain.Category
import ru.sfu.kgp.domain.Complaint
import ru.sfu.kgp.domain.Status
import ru.sfu.kgp.domain.fmtDate
import ru.sfu.kgp.ui.theme.KgpColors
import ru.sfu.kgp.ui.theme.LightKgp
import ru.sfu.kgp.ui.theme.LocalKgp
import ru.sfu.kgp.ui.theme.StickerInk
import ru.sfu.kgp.ui.theme.SymbolsFill
import ru.sfu.kgp.ui.theme.SymbolsOutline
import ru.sfu.kgp.ui.theme.Unbounded
import ru.sfu.kgp.ui.theme.parseHex
import ru.sfu.kgp.ui.theme.status

/** Material Symbols glyph through font ligatures — the same icons as on the site. Decorative for TalkBack. */
@Composable
fun Sym(name: String, modifier: Modifier = Modifier, size: TextUnit = 22.sp, color: Color = Color.Unspecified, fill: Boolean = false) {
    Text(
        name,
        modifier = modifier.clearAndSetSemantics { },
        fontFamily = if (fill) SymbolsFill else SymbolsOutline,
        fontSize = size,
        lineHeight = size,
        color = if (color == Color.Unspecified) LocalKgp.current.fg else color,
        maxLines = 1,
    )
}

/** Clean modern surface matching «Тёплый Енисей» v2: soft elevation, delicate hairline border, rounded shape. */
fun Modifier.sticker(k: KgpColors, bg: Color, radius: Dp = 16.dp, shadow: Dp = 3.dp, outline: Dp = 1.dp, shadowColor: Color = k.hard): Modifier {
    val shape = RoundedCornerShape(radius)
    val elev = if (shadow > 0.dp) shadow.coerceAtMost(8.dp) else 0.dp
    return this
        .then(if (elev > 0.dp) Modifier.shadow(elev, shape, ambientColor = shadowColor, spotColor = shadowColor) else Modifier)
        .clip(shape)
        .background(bg)
        .then(if (outline > 0.dp) Modifier.border(outline.coerceAtMost(1.dp), k.ink, shape) else Modifier)
}

@Composable
private fun pressOffset(source: MutableInteractionSource, depth: Dp): Dp {
    val pressed by source.collectIsPressedAsState()
    return if (pressed) depth else 0.dp
}

enum class BtnKind { PRIMARY, ACCENT, TONAL, OUTLINE, TEXT, ON, DANGER }

@Composable
fun KBtn(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    kind: BtnKind = BtnKind.PRIMARY,
    icon: String? = null,
    iconFill: Boolean = false,
    enabled: Boolean = true,
) {
    val k = LocalKgp.current
    val (bg, fg) = when (kind) {
        BtnKind.PRIMARY -> k.primary to k.onPrimary
        BtnKind.ON -> k.primary to k.onPrimary
        BtnKind.ACCENT -> k.accent to k.onAccent
        BtnKind.TONAL -> k.primarySoft to k.primary
        BtnKind.OUTLINE -> k.surface to k.fg
        BtnKind.TEXT -> Color.Transparent to k.primary
        BtnKind.DANGER -> k.bad to Color.White
    }
    val src = remember { MutableInteractionSource() }
    val elev = when {
        kind == BtnKind.TEXT || !enabled -> 0.dp
        kind == BtnKind.OUTLINE || kind == BtnKind.TONAL -> 1.dp
        else -> 3.dp
    }
    val sink = pressOffset(src, if (elev > 0.dp) 1.dp else 0.dp)
    val outline = if (kind == BtnKind.OUTLINE) 1.dp else 0.dp
    Row(
        modifier
            .heightIn(min = 48.dp)
            .alpha(if (enabled) 1f else 0.45f)
            .offset(y = sink)
            .then(
                if (kind == BtnKind.TEXT) Modifier.clip(RoundedCornerShape(14.dp))
                else Modifier.sticker(k, bg, radius = 14.dp, shadow = elev, outline = outline),
            )
            .clickable(interactionSource = src, indication = LocalIndication.current, enabled = enabled, role = Role.Button, onClick = onClick)
            .padding(horizontal = if (kind == BtnKind.TEXT) 12.dp else 18.dp),
        horizontalArrangement = Arrangement.Center,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (icon != null) {
            Sym(icon, size = 20.sp, color = fg, fill = iconFill)
            Spacer(Modifier.width(8.dp))
        }
        Text(
            text, color = fg, fontWeight = FontWeight.SemiBold, fontSize = 14.sp, textAlign = TextAlign.Center,
            textDecoration = if (kind == BtnKind.TEXT) TextDecoration.Underline else null,
        )
    }
}

@Composable
fun IconBtn(icon: String, label: String, onClick: () -> Unit, modifier: Modifier = Modifier, tonal: Boolean = false, onDark: Boolean = false, on: Boolean = false) {
    val k = LocalKgp.current
    val bg = when {
        on -> k.primary
        onDark -> Color(0xE6FFFFFF)
        tonal -> k.surface
        else -> Color.Transparent
    }
    val fg = when {
        on -> k.onPrimary
        onDark -> StickerInk
        else -> k.fg
    }
    val raised = on || tonal || onDark
    Box(
        modifier
            .size(46.dp)
            .then(if (raised) Modifier.sticker(if (onDark) LightKgp else k, bg, radius = 14.dp, shadow = 3.dp, outline = if (on) 0.dp else 1.dp) else Modifier.clip(RoundedCornerShape(14.dp)))
            .clickable(onClickLabel = label, role = Role.Button, onClick = onClick)
            .semantics { contentDescription = label },
        contentAlignment = Alignment.Center,
    ) { Sym(icon, color = fg, fill = on) }
}

@Composable
fun BellIconBtn(unread: Int, onClick: () -> Unit, modifier: Modifier = Modifier, tonal: Boolean = false) {
    val k = LocalKgp.current
    Box(modifier) {
        IconBtn("notifications", if (unread > 0) "Уведомления: $unread непрочитанных" else "Уведомления", onClick, tonal = tonal)
        if (unread > 0) Text(
            if (unread > 9) "9+" else "$unread",
            color = Color.White,
            fontSize = 10.sp,
            fontWeight = FontWeight.Bold,
            modifier = Modifier
                .align(Alignment.TopEnd)
                .offset(x = (-2).dp, y = 2.dp)
                .clip(RoundedCornerShape(8.dp))
                .background(k.accent)
                .padding(horizontal = 5.dp, vertical = 1.dp),
        )
    }
}

@Composable
fun KChip(text: String, on: Boolean, onClick: () -> Unit, icon: String? = null, raised: Boolean = false, modifier: Modifier = Modifier) {
    val k = LocalKgp.current
    val bg = if (on) k.primary else k.surface
    val fg = if (on) k.onPrimary else k.fg
    Row(
        modifier
            .heightIn(min = 38.dp)
            .sticker(k, bg, radius = 20.dp, shadow = if (raised) 2.dp else 0.dp, outline = if (on) 0.dp else 1.dp)
            .clickable(role = Role.Checkbox, onClick = onClick)
            .semantics { selected = on }
            .padding(horizontal = 14.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (icon != null) {
            Sym(icon, size = 17.sp, color = fg)
            Spacer(Modifier.width(6.dp))
        }
        Text(text, fontSize = 13.sp, fontWeight = FontWeight.SemiBold, color = fg, maxLines = 1)
    }
}

@Composable
fun StatusChip(s: Status, modifier: Modifier = Modifier) {
    val k = LocalKgp.current
    val (bg, fg) = k.status(s)
    Row(
        modifier.clip(RoundedCornerShape(8.dp)).background(bg).heightIn(min = 24.dp).padding(horizontal = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(Modifier.size(6.dp).clip(CircleShape).background(fg))
        Spacer(Modifier.width(6.dp))
        Text(s.title, color = fg, fontSize = 11.sp, fontWeight = FontWeight.SemiBold, maxLines = 1)
    }
}

@Composable
fun DemoTag() {
    val k = LocalKgp.current
    Row(verticalAlignment = Alignment.CenterVertically) {
        Sym("science", size = 14.sp, color = k.fg3)
        Text(" пример", fontSize = 11.sp, color = k.fg3)
    }
}

@Composable
fun TopBar(title: String, onBack: (() -> Unit)? = null, subtitle: String? = null, actions: @Composable RowScope.() -> Unit = {}) {
    val k = LocalKgp.current
    Row(
        Modifier.fillMaxWidth().background(k.bg).statusBarsPadding().heightIn(min = 62.dp).padding(horizontal = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (onBack != null) IconBtn("arrow_back", "Назад", onBack)
        Row(Modifier.weight(1f).padding(start = 8.dp), verticalAlignment = Alignment.CenterVertically) {
            Text(title, fontSize = 19.sp, fontFamily = Unbounded, fontWeight = FontWeight.SemiBold, color = k.fg, modifier = Modifier.semantics { heading() }, maxLines = 1, overflow = TextOverflow.Ellipsis)
            if (subtitle != null) Text(" · $subtitle", fontSize = 13.sp, color = k.fg2)
        }
        actions()
    }
}

@Composable
fun SectionTitle(text: String) {
    val k = LocalKgp.current
    Row(Modifier.padding(start = 16.dp, end = 16.dp, top = 22.dp, bottom = 10.dp).semantics { heading() }, verticalAlignment = Alignment.CenterVertically) {
        Box(Modifier.size(4.dp, 14.dp).clip(RoundedCornerShape(2.dp)).background(k.primary))
        Spacer(Modifier.width(8.dp))
        Text(text.uppercase(), color = k.fg2, fontSize = 11.sp, fontFamily = Unbounded, fontWeight = FontWeight.SemiBold, letterSpacing = 0.7.sp)
    }
}

@Composable
fun KCard(modifier: Modifier = Modifier, bg: Color? = null, border: Boolean = true, content: @Composable () -> Unit) {
    val k = LocalKgp.current
    Box(modifier.sticker(k, bg ?: k.surface, shadow = if (border) 2.dp else 0.dp, outline = 1.dp)) { content() }
}

/** Category illustration instead of a photo (demo data has no photos), as in the prototype. */
@Composable
fun Illustration(cat: Category, iconSize: TextUnit = 34.sp, modifier: Modifier = Modifier) {
    val col = parseHex(cat.color)
    Box(
        modifier.fillMaxSize().background(Brush.linearGradient(listOf(col, col.copy(alpha = 0.8f), Color(0x55000000))))
            .semantics { contentDescription = "Иллюстрация категории ${cat.name}" },
        contentAlignment = Alignment.Center,
    ) { Sym(cat.icon, size = iconSize, color = Color.White.copy(alpha = 0.92f), fill = true) }
}

@Composable
fun PhotoOrIllustration(c: Complaint, cat: Category, index: Int = 0, iconSize: TextUnit = 34.sp) {
    val url = c.gallery.getOrNull(index)?.url.orEmpty()
    if (url.isEmpty()) Illustration(cat, iconSize)
    else SubcomposeAsyncImage(
        model = url,
        contentDescription = "Фото проблемы: ${c.title}",
        contentScale = ContentScale.Crop,
        modifier = Modifier.fillMaxSize(),
        loading = { Illustration(cat, iconSize) },
        error = { Illustration(cat, iconSize) },
    )
}

@Composable
fun Thumb(c: Complaint, cat: Category, size: Dp = 76.dp) {
    val k = LocalKgp.current
    Box(Modifier.size(size).clip(RoundedCornerShape(12.dp)).background(k.surface2).border(1.dp, k.line, RoundedCornerShape(12.dp))) { PhotoOrIllustration(c, cat) }
}

@Composable
fun ComplaintItem(c: Complaint, cat: Category, distance: String? = null, onClick: () -> Unit) {
    val k = LocalKgp.current
    val src = remember { MutableInteractionSource() }
    val sink = pressOffset(src, 1.dp)
    Row(
        Modifier.fillMaxWidth().offset(y = sink).sticker(k, k.surface, shadow = 2.dp)
            .clickable(interactionSource = src, indication = LocalIndication.current, onClickLabel = "Открыть обращение", onClick = onClick).padding(12.dp),
        horizontalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Thumb(c, cat)
        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                StatusChip(c.status)
                if (c.demo) DemoTag()
            }
            Text(c.title, fontWeight = FontWeight.SemiBold, maxLines = 2, overflow = TextOverflow.Ellipsis, color = k.fg, lineHeight = 19.sp)
            Meta(cat.icon, cat.name, "thumb_up", c.supports.toString())
            Meta("place", c.address, null, fmtDate(c.createdAt))
            if (c.comments > 0 || distance != null) Row(verticalAlignment = Alignment.CenterVertically) {
                if (c.comments > 0) {
                    Sym("forum", size = 15.sp, color = k.fg2)
                    Text(" ${c.comments}   ", fontSize = 12.sp, color = k.fg2)
                }
                if (distance != null) Text(
                    " $distance ", fontSize = 12.sp, color = k.primary, fontWeight = FontWeight.SemiBold,
                    modifier = Modifier.clip(RoundedCornerShape(6.dp)).background(k.primarySoft).padding(horizontal = 6.dp, vertical = 1.dp),
                )
            }
        }
    }
}

@Composable
private fun Meta(icon1: String, t1: String, icon2: String?, t2: String) {
    val k = LocalKgp.current
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
        Sym(icon1, size = 15.sp, color = k.fg2)
        Text(t1, fontSize = 12.sp, color = k.fg2, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f, fill = false))
        Spacer(Modifier.width(6.dp))
        if (icon2 != null) Sym(icon2, size = 15.sp, color = k.fg2)
        Text(t2, fontSize = 12.sp, color = k.fg2, maxLines = 1)
    }
}

@Composable
fun EmptyState(icon: String, text: String, action: (@Composable () -> Unit)? = null) {
    val k = LocalKgp.current
    Column(Modifier.fillMaxWidth().padding(horizontal = 24.dp, vertical = 40.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Box(Modifier.size(72.dp).sticker(k, k.primarySoft, radius = 22.dp, shadow = 0.dp, outline = 0.dp), contentAlignment = Alignment.Center) { Sym(icon, size = 34.sp, color = k.primary) }
        Spacer(Modifier.size(14.dp))
        Text(text, color = k.fg2, textAlign = TextAlign.Center)
        if (action != null) {
            Spacer(Modifier.size(12.dp))
            action()
        }
    }
}

@Composable
fun Banner(icon: String, text: String, warn: Boolean = false, action: (@Composable () -> Unit)? = null) {
    val k = LocalKgp.current
    Row(
        Modifier.padding(horizontal = 16.dp, vertical = 6.dp).fillMaxWidth().sticker(k, if (warn) k.warnSoft else k.surface2, shadow = 0.dp, outline = 1.dp)
            .padding(horizontal = 12.dp, vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        Sym(icon, color = if (warn) k.warn else k.fg2)
        Text(text, fontSize = 13.sp, color = k.fg, modifier = Modifier.weight(1f))
        action?.invoke()
    }
}

@Composable
fun ListGroup(content: @Composable () -> Unit) {
    val k = LocalKgp.current
    Column(Modifier.padding(horizontal = 16.dp).fillMaxWidth().sticker(k, k.surface, shadow = 2.dp)) { content() }
}

@Composable
fun ListRow(icon: String, title: String, subtitle: String? = null, trailing: String? = null, danger: Boolean = false, chevron: Boolean = false, switch: Boolean? = null, onClick: () -> Unit) {
    val k = LocalKgp.current
    Row(
        Modifier.fillMaxWidth().heightIn(min = 52.dp)
            .clickable(role = if (switch != null) Role.Switch else Role.Button, onClick = onClick)
            .then(if (switch != null) Modifier.semantics { selected = switch } else Modifier)
            .padding(horizontal = 14.dp, vertical = 11.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        Box(Modifier.size(36.dp).clip(RoundedCornerShape(10.dp)).background(if (danger) k.badSoft else k.primarySoft), contentAlignment = Alignment.Center) {
            Sym(icon, size = 19.sp, color = if (danger) k.bad else k.primary)
        }
        Column(Modifier.weight(1f)) {
            Text(title, color = if (danger) k.bad else k.fg, fontWeight = FontWeight.SemiBold)
            if (subtitle != null) Text(subtitle, fontSize = 13.sp, color = k.fg2)
        }
        if (trailing != null) Text(trailing, fontSize = 13.sp, color = k.fg2)
        if (switch != null) KSwitch(switch)
        if (chevron) Sym("chevron_right", color = k.fg2)
    }
}

@Composable
fun KSwitch(on: Boolean) {
    val k = LocalKgp.current
    Box(
        Modifier.size(48.dp, 28.dp).clip(RoundedCornerShape(14.dp)).background(if (on) k.primary else k.surface3)
            .padding(3.dp),
        contentAlignment = if (on) Alignment.CenterEnd else Alignment.CenterStart,
    ) { Box(Modifier.size(22.dp).clip(CircleShape).background(if (on) k.onPrimary else k.surface)) }
}

@Composable
fun Stat(value: String, label: String, modifier: Modifier = Modifier) {
    val k = LocalKgp.current
    Column(modifier.sticker(k, k.surface, shadow = 2.dp).padding(12.dp).widthIn(min = 60.dp)) {
        Text(value, fontSize = 24.sp, fontFamily = Unbounded, fontWeight = FontWeight.SemiBold, color = k.fg, lineHeight = 28.sp)
        Text(label, fontSize = 12.sp, color = k.fg2, fontWeight = FontWeight.Medium)
    }
}

val ScreenPadding = PaddingValues(bottom = 96.dp)
