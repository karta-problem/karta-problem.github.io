package ru.sfu.kgp

import androidx.activity.ComponentActivity
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import ru.sfu.kgp.data.ThemeMode
import ru.sfu.kgp.domain.StatusFilter
import ru.sfu.kgp.ui.MainViewModel
import ru.sfu.kgp.ui.screens.DetailScreen
import ru.sfu.kgp.ui.screens.GuideScreen
import ru.sfu.kgp.ui.theme.KgpTheme

/** Robolectric UI tests for v1.4 features: Citizen Guide, Emergency Services 005/112, Detail utilities & filter reset. */
@RunWith(RobolectricTestRunner::class)
class GuideUiTest {
    @get:Rule val rule = createAndroidComposeRule<ComponentActivity>()

    @Test fun guideDisplaysStepsAndOpensServicesDialog() {
        val c = testContainer(rule.activity)
        runBlocking { c.backend.init() }
        val vm = MainViewModel(c)
        rule.setContent {
            val s by vm.state.collectAsState()
            KgpTheme(ThemeMode.LIGHT) {
                GuideScreen(s, vm, onNotif = {}, onStats = {}, onWeather = {}, onAbout = {})
            }
        }
        rule.waitForIdle()
        rule.onNodeWithText("Как сообщить о проблеме и довести её до ремонта").assertIsDisplayed()
        rule.onNodeWithText("Сфотографируйте проблему без лишнего").assertIsDisplayed()
        rule.onNodeWithTag("guide-services").performClick()
        rule.waitForIdle()
        rule.onNodeWithTag("services-dialog").assertIsDisplayed()
        rule.onNodeWithText("Служба 005 (ЕДДС Красноярска)").assertIsDisplayed()
    }

    @Test fun detailShowsYandexCoordsAndServicesUtilities() {
        val c = testContainer(rule.activity)
        runBlocking { c.backend.init() }
        val vm = MainViewModel(c)
        rule.setContent {
            val s by vm.state.collectAsState()
            KgpTheme(ThemeMode.LIGHT) {
                DetailScreen("demo-9", s, vm, c.http, c.photos, onBack = {}, onAppeal = {}, onOpen = {})
            }
        }
        rule.waitUntil(5_000) {
            rule.onAllNodes(androidx.compose.ui.test.hasTestTag("yandex-maps")).fetchSemanticsNodes().isNotEmpty()
        }
        rule.onNodeWithTag("yandex-maps").assertExists()
        rule.onNodeWithTag("copy-coords").assertExists()
        rule.onNodeWithTag("services-005").assertExists()
    }

    @Test fun hasActiveFiltersAndResetWorkCleanly() {
        val c = testContainer(rule.activity)
        val vm = MainViewModel(c)
        assertFalse(vm.state.value.hasActiveFilters)
        vm.setStatusFilter(StatusFilter.RESOLVED)
        assertTrue(vm.state.value.hasActiveFilters)
        vm.resetFilters()
        assertFalse(vm.state.value.hasActiveFilters)
        vm.setSearch("яма")
        assertTrue(vm.state.value.hasActiveFilters)
        vm.resetFilters()
        assertFalse(vm.state.value.hasActiveFilters)
    }
}
