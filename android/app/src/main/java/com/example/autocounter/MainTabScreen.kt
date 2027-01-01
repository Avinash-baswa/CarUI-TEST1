package com.example.autocounter

import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.car.app.CarContext
import androidx.car.app.CarToast
import androidx.car.app.Screen
import androidx.car.app.model.Action
import androidx.car.app.model.CarColor
import androidx.car.app.model.CarIcon
import androidx.car.app.model.ItemList
import androidx.car.app.model.ListTemplate
import androidx.car.app.model.Pane
import androidx.car.app.model.PaneTemplate
import androidx.car.app.model.ParkedOnlyOnClickListener
import androidx.car.app.model.Row
import androidx.car.app.model.Tab
import androidx.car.app.model.TabContents
import androidx.car.app.model.TabTemplate
import androidx.car.app.model.Template
import androidx.core.graphics.drawable.IconCompat

class MainTabScreen(carContext: CarContext) : Screen(carContext) {

    private val prefs = carContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    private var activeTabId: String = TAB_COUNTER_ID

    override fun onGetTemplate(): Template {
        val counterIcon = CarIcon.Builder(
            IconCompat.createWithResource(carContext, R.drawable.ic_tab_counter)
        ).build()

        val websiteIcon = CarIcon.Builder(
            IconCompat.createWithResource(carContext, R.drawable.ic_tab_website)
        ).build()

        val activeContent: Template = when (activeTabId) {
            TAB_WEBSITE_ID -> buildWebsitePane()
            else -> buildCounterList()
        }

        return TabTemplate.Builder(
            object : TabTemplate.TabCallback {
                override fun onTabSelected(tabContentId: String) {
                    activeTabId = tabContentId
                    invalidate()
                }
            }
        )
            .setHeaderAction(Action.APP_ICON)
            .setActiveTabContentId(activeTabId)
            .addTab(
                Tab.Builder()
                    .setTitle("Counter")
                    .setIcon(counterIcon)
                    .setContentId(TAB_COUNTER_ID)
                    .build()
            )
            .addTab(
                Tab.Builder()
                    .setTitle("Website")
                    .setIcon(websiteIcon)
                    .setContentId(TAB_WEBSITE_ID)
                    .build()
            )
            .setTabContents(TabContents.Builder(activeContent).build())
            .build()
    }

    private fun buildCounterList(): ListTemplate {
        val count = prefs.getInt(KEY_COUNT, 0)
        val goalLine = if (count >= TARGET_GOAL) {
            "Goal reached ($TARGET_GOAL)"
        } else {
            "Goal: $TARGET_GOAL (${(TARGET_GOAL - count).coerceAtLeast(0)} remaining)"
        }

        val itemList = ItemList.Builder()
            .addItem(
                Row.Builder()
                    .setTitle("Daily Stops: $count")
                    .addText(goalLine)
                    .build()
            )
            .addItem(
                Row.Builder()
                    .setTitle("Add +$STEP_SIZE")
                    .addText("Increase count by $STEP_SIZE")
                    .setOnClickListener {
                        updateCount(count + STEP_SIZE)
                    }
                    .build()
            )
            .addItem(
                Row.Builder()
                    .setTitle("Subtract -$STEP_SIZE")
                    .addText(if (count > 0) "Decrease count by $STEP_SIZE" else "Already at 0")
                    .setOnClickListener {
                        updateCount((count - STEP_SIZE).coerceAtLeast(0))
                    }
                    .build()
            )
            .addItem(
                Row.Builder()
                    .setTitle("Reset counter")
                    .addText("Set Daily Stops back to 0")
                    .setOnClickListener {
                        if (count != 0) {
                            updateCount(0)
                            CarToast.makeText(carContext, "Counter reset to 0", CarToast.LENGTH_SHORT).show()
                        }
                    }
                    .build()
            )
            .build()

        return ListTemplate.Builder()
            .setSingleList(itemList)
            .build()
    }

    private fun buildWebsitePane(): PaneTemplate {
        val openOnPhoneListener = ParkedOnlyOnClickListener.create {
            val intent = Intent(Intent.ACTION_VIEW, Uri.parse(WEBSITE_URL)).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            try {
                carContext.startActivity(intent)
                CarToast.makeText(carContext, "Opening website on your phone", CarToast.LENGTH_SHORT).show()
            } catch (_: ActivityNotFoundException) {
                CarToast.makeText(carContext, "No browser app found on phone", CarToast.LENGTH_LONG).show()
            }
        }

        val pane = Pane.Builder()
            .addRow(
                Row.Builder()
                    .setTitle("My Website")
                    .addText(WEBSITE_URL)
                    .build()
            )
            .addRow(
                Row.Builder()
                    .setTitle("Opens on phone while parked")
                    .addText("Web browsing is disabled while driving for safety.")
                    .build()
            )
            .addAction(
                Action.Builder()
                    .setTitle("Open on Phone")
                    .setBackgroundColor(CarColor.BLUE)
                    .setOnClickListener(openOnPhoneListener)
                    .build()
            )
            .build()

        return PaneTemplate.Builder(pane).build()
    }

    private fun updateCount(nextValue: Int) {
        prefs.edit().putInt(KEY_COUNT, nextValue).apply()
        invalidate()
    }

    companion object {
        const val PREFS_NAME = "auto_counter_prefs"
        const val KEY_COUNT = "saved_count"
        private const val TAB_COUNTER_ID = "tab_counter"
        private const val TAB_WEBSITE_ID = "tab_website"
        private const val STEP_SIZE = 1
        private const val TARGET_GOAL = 12
        private const val WEBSITE_URL = "https://example.com"
    }
}
