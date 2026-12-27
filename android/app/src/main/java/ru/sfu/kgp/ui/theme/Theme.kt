package ru.sfu.kgp.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import ru.sfu.kgp.R
import ru.sfu.kgp.data.ThemeMode
import ru.sfu.kgp.domain.Status

/**
 * Design tokens «Тёплый Енисей» v2 — harmonized with https://karta-problem.github.io/:
 * warm light paper (#F5F4EF), crisp white cards, deep Yenisei teal (#0F6A64) for navigation,
 * terracotta (#D65736) strictly for the primary "Report" action, and clean dark mode (#101516).
 */
@Immutable
data class KgpColors(
    val bg: Color, val surface: Color, val surface2: Color, val surface3: Color,
    val fg: Color, val fg2: Color, val fg3: Color, val line: Color,
    val primary: Color, val primary2: Color, val onPrimary: Color, val primarySoft: Color,
    val accent: Color, val onAccent: Color, val accentSoft: Color,
    val ok: Color, val okSoft: Color, val warn: Color, val warnSoft: Color,
    val bad: Color, val badSoft: Color, val info: Color, val infoSoft: Color, val mutedSoft: Color,
    val scrim: Color, val dark: Boolean,
    val ink: Color = Color(0x24162220), val hard: Color = Color(0x14162220),
    val lime: Color = Color(0xFFDCEEEB), val orange: Color = Color(0xFFD65736), val violet: Color = Color(0xFF0F6A64),
    val sun: Color = Color(0xFFFFF3CD), val pink: Color = Color(0xFFFCE0DD), val blue: Color = Color(0xFF1D5C8C),
)

/** Deep readable slate-ink for text on light tinted surfaces (sun / pink / soft teal). */
val StickerInk = Color(0xFF162220)

private fun c(hex: Long) = Color(0xFF000000 or hex)

val LightKgp = KgpColors(
    bg = c(0xF5F4EF), surface = c(0xFFFFFF), surface2 = c(0xECEAE3), surface3 = c(0xE1DDD3),
    fg = c(0x162220), fg2 = c(0x52615E), fg3 = c(0x7B8885), line = Color(0x1F162220),
    primary = c(0x0F6A64), primary2 = c(0x168079), onPrimary = c(0xFFFFFF), primarySoft = c(0xDCEEEB),
    accent = c(0xD65736), onAccent = c(0xFFFFFF), accentSoft = c(0xFBE5DF),
    ok = c(0x157F4C), okSoft = c(0xD7F2E3), warn = c(0x9A5B00), warnSoft = c(0xFFF3CD),
    bad = c(0xC62828), badSoft = c(0xFCE0DD), info = c(0x1D5C8C), infoSoft = c(0xDCEAF6), mutedSoft = c(0xEAE7DE),
    scrim = Color(0x73162220), dark = false,
)

val DarkKgp = KgpColors(
    bg = c(0x101516), surface = c(0x182022), surface2 = c(0x212B2E), surface3 = c(0x2B373B),
    fg = c(0xF2F1EC), fg2 = c(0xAEB9B7), fg3 = c(0x82908D), line = Color(0x24F2F1EC),
    primary = c(0x2CB5AC), primary2 = c(0x47C9C0), onPrimary = c(0x0C1A19), primarySoft = c(0x193836),
    accent = c(0xEA6E4C), onAccent = c(0xFFFFFF), accentSoft = c(0x3D2118),
    ok = c(0x5BD196), okSoft = c(0x133324), warn = c(0xF5C249), warnSoft = c(0x382B0E),
    bad = c(0xF28482), badSoft = c(0x451B1B), info = c(0x6CB4EE), infoSoft = c(0x182D42), mutedSoft = c(0x242E30),
    scrim = Color(0x99000000), dark = true,
    ink = Color(0x2BF2F1EC), hard = Color(0x38000000),
    lime = c(0x2CB5AC), orange = c(0xEA6E4C), violet = c(0x154F4B),
    sun = c(0xFFE7A3), pink = c(0xF9C6C2), blue = c(0x6CB4EE),
)

val LocalKgp = staticCompositionLocalOf { LightKgp }

val Golos = FontFamily(
    Font(R.font.golos_400, FontWeight.Normal),
    Font(R.font.golos_500, FontWeight.Medium),
    Font(R.font.golos_600, FontWeight.SemiBold),
    Font(R.font.golos_700, FontWeight.Bold),
)
val Unbounded = FontFamily(Font(R.font.unbounded_600, FontWeight.SemiBold))
val SymbolsOutline = FontFamily(Font(R.font.symbols_outline))
val SymbolsFill = FontFamily(Font(R.font.symbols_fill))

/** Status pill colours (background to text) matching the live website badges. */
fun KgpColors.status(s: Status): Pair<Color, Color> = if (dark) when (s) {
    Status.MODERATION -> c(0x2B2F31) to c(0xD5DAD9)
    Status.PUBLISHED -> c(0x1B3146) to c(0x93C5FD)
    Status.SENT -> c(0x2E2547) to c(0xC4B5FD)
    Status.WORK -> c(0x3A2D10) to c(0xFCD34D)
    Status.RESOLVED_WAIT -> c(0x163829) to c(0x6EE7B7)
    Status.RESOLVED -> c(0x154236) to c(0x5EEAD4)
    Status.REJECTED -> c(0x421D1D) to c(0xFCA5A5)
    Status.DUPLICATE -> c(0x2A2D2E) to c(0x9CA3AF)
} else when (s) {
    Status.MODERATION -> c(0xECEAE3) to c(0x4B5553)
    Status.PUBLISHED -> c(0xDBEAFE) to c(0x1E40AF)
    Status.SENT -> c(0xEDE9FE) to c(0x5B21B6)
    Status.WORK -> c(0xFEF3C7) to c(0x92400E)
    Status.RESOLVED_WAIT -> c(0xD1FAE5) to c(0x065F46)
    Status.RESOLVED -> c(0xDCEEEB) to c(0x0F6A64)
    Status.REJECTED -> c(0xFEE2E2) to c(0x991B1B)
    Status.DUPLICATE -> c(0xECEAE3) to c(0x64706D)
}

fun parseHex(hex: String): Color = runCatching { Color(android.graphics.Color.parseColor(hex)) }.getOrDefault(Color.Gray)

@Composable
fun KgpTheme(mode: ThemeMode, content: @Composable () -> Unit) {
    val dark = when (mode) {
        ThemeMode.SYSTEM -> isSystemInDarkTheme()
        ThemeMode.LIGHT -> false
        ThemeMode.DARK -> true
    }
    val k = if (dark) DarkKgp else LightKgp
    val scheme = (if (dark) darkColorScheme() else lightColorScheme()).copy(
        primary = k.primary, onPrimary = k.onPrimary, primaryContainer = k.primarySoft, onPrimaryContainer = k.primary,
        secondary = k.accent, onSecondary = k.onAccent, background = k.bg, onBackground = k.fg,
        surface = k.surface, onSurface = k.fg, surfaceVariant = k.surface2, onSurfaceVariant = k.fg2,
        outline = k.line, error = k.bad, surfaceContainerHigh = k.surface, surfaceContainer = k.surface,
    )
    val base = TextStyle(fontFamily = Golos, color = k.fg)
    val typo = Typography(
        bodyLarge = base.copy(fontSize = 15.sp, lineHeight = 22.sp),
        bodyMedium = base.copy(fontSize = 15.sp, lineHeight = 22.sp),
        bodySmall = base.copy(fontSize = 13.sp, lineHeight = 18.sp),
        labelLarge = base.copy(fontSize = 15.sp, fontWeight = FontWeight.SemiBold),
        labelMedium = base.copy(fontSize = 13.sp, fontWeight = FontWeight.Medium),
        labelSmall = base.copy(fontSize = 12.sp),
        titleLarge = base.copy(fontSize = 20.sp, fontWeight = FontWeight.SemiBold),
        titleMedium = base.copy(fontSize = 17.sp, fontWeight = FontWeight.SemiBold),
        headlineSmall = base.copy(fontSize = 22.sp, fontWeight = FontWeight.SemiBold, lineHeight = 28.sp),
    )
    CompositionLocalProvider(LocalKgp provides k) {
        MaterialTheme(colorScheme = scheme, typography = typo, content = content)
    }
}
