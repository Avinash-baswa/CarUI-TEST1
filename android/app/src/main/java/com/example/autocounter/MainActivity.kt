package com.example.autocounter

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Bundle
import android.util.TypedValue
import android.view.Gravity
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast

class MainActivity : Activity() {

    private lateinit var countText: TextView
    private lateinit var goalText: TextView
    private val prefs by lazy {
        getSharedPreferences(MainTabScreen.PREFS_NAME, Context.MODE_PRIVATE)
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER_HORIZONTAL
            setBackgroundColor(Color.parseColor("#0D1117"))
            setPadding(dp(24), dp(48), dp(24), dp(24))
        }

        val title = TextView(this).apply {
            text = "AutoCounter"
            setTextColor(Color.parseColor("#E6EDF3"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 24f)
            typeface = Typeface.DEFAULT_BOLD
            gravity = Gravity.CENTER
        }

        val subtitle = TextView(this).apply {
            text = "Daily Stops"
            setTextColor(Color.parseColor("#8B949E"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 15f)
            gravity = Gravity.CENTER
            setPadding(0, dp(24), 0, dp(4))
        }

        countText = TextView(this).apply {
            setTextColor(Color.WHITE)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 64f)
            typeface = Typeface.MONOSPACE
            gravity = Gravity.CENTER
        }

        goalText = TextView(this).apply {
            setTextColor(Color.parseColor("#93C5FD"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 14f)
            gravity = Gravity.CENTER
            setPadding(0, dp(4), 0, dp(28))
        }

        val buttonRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER
        }

        val minusButton = createStyledButton("-1", "#212733", "#E6EDF3").apply {
            setOnClickListener {
                saveCount((getCount() - STEP_SIZE).coerceAtLeast(0))
            }
        }

        val plusButton = createStyledButton("+1", "#2563EB", "#FFFFFF").apply {
            setOnClickListener {
                saveCount(getCount() + STEP_SIZE)
            }
        }

        val halfParams = LinearLayout.LayoutParams(0, dp(56), 1f).apply {
            marginEnd = dp(8)
        }
        val halfParamsEnd = LinearLayout.LayoutParams(0, dp(56), 1f).apply {
            marginStart = dp(8)
        }
        buttonRow.addView(minusButton, halfParams)
        buttonRow.addView(plusButton, halfParamsEnd)

        val resetButton = createStyledButton("Reset Counter", "#161B22", "#E6EDF3").apply {
            setOnClickListener {
                saveCount(0)
                Toast.makeText(this@MainActivity, "Counter reset to 0", Toast.LENGTH_SHORT).show()
            }
        }

        val websiteButton = createStyledButton("Open My Website", "#1E3A8A", "#FFFFFF").apply {
            setOnClickListener {
                openWebsite()
            }
        }

        val fullParams = LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        )
        val spacedButtonParams = LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            dp(52)
        ).apply {
            topMargin = dp(12)
        }

        root.addView(title, fullParams)
        root.addView(subtitle, fullParams)
        root.addView(countText, fullParams)
        root.addView(goalText, fullParams)
        root.addView(buttonRow, fullParams)
        root.addView(resetButton, spacedButtonParams)
        root.addView(websiteButton, spacedButtonParams)

        val helper = TextView(this).apply {
            text = "Connect to Android Auto to view both tabs on your car screen."
            setTextColor(Color.parseColor("#6E7681"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 12f)
            gravity = Gravity.CENTER
            setPadding(0, dp(24), 0, 0)
        }
        root.addView(helper, fullParams)

        setContentView(root)
        refreshUi()
    }

    override fun onResume() {
        super.onResume()
        refreshUi()
    }

    private fun getCount(): Int = prefs.getInt(MainTabScreen.KEY_COUNT, 0)

    private fun saveCount(value: Int) {
        prefs.edit().putInt(MainTabScreen.KEY_COUNT, value).apply()
        refreshUi()
    }

    private fun refreshUi() {
        val current = getCount()
        countText.text = current.toString()
        goalText.text = if (current >= TARGET_GOAL) {
            "Goal reached ($TARGET_GOAL)"
        } else {
            "Goal: $TARGET_GOAL (${(TARGET_GOAL - current).coerceAtLeast(0)} remaining)"
        }
    }

    private fun openWebsite() {
        val intent = Intent(Intent.ACTION_VIEW, Uri.parse(WEBSITE_URL))
        try {
            startActivity(intent)
        } catch (_: ActivityNotFoundException) {
            Toast.makeText(this, "No browser app found", Toast.LENGTH_LONG).show()
        }
    }

    private fun createStyledButton(label: String, bgHex: String, textHex: String): Button {
        return Button(this).apply {
            text = label
            isAllCaps = false
            setTextColor(Color.parseColor(textHex))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 15f)
            background = GradientDrawable().apply {
                setColor(Color.parseColor(bgHex))
                cornerRadius = dp(12).toFloat()
            }
        }
    }

    private fun dp(value: Int): Int {
        return TypedValue.applyDimension(
            TypedValue.COMPLEX_UNIT_DIP,
            value.toFloat(),
            resources.displayMetrics
        ).toInt()
    }

    companion object {
        private const val STEP_SIZE = 1
        private const val TARGET_GOAL = 12
        private const val WEBSITE_URL = "https://example.com"
    }
}
