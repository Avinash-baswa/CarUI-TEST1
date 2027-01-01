import { CATEGORY_OPTIONS, validatePackageId, validateWebsiteUrl } from '../data/defaults';
import { AppConfig, GeneratedFile } from '../types';

function escapeKotlinString(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\$/g, '\\$')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '');
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function toSafeProjectSlug(appName: string): string {
  return (
    appName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'autocounter'
  );
}

export function generateAndroidProject(config: AppConfig): GeneratedFile[] {
  const pkgCheck = validatePackageId(config.packageId);
  const pkg = pkgCheck.valid ? config.packageId.trim() : 'com.example.autocounter';
  const pkgPath = pkg.replace(/\./g, '/');

  const urlCheck = validateWebsiteUrl(config.websiteUrl);
  const safeUrl = urlCheck.valid ? urlCheck.normalized : 'https://example.com';

  const appName = config.appName.trim() || 'AutoCounter';
  const projectSlug = toSafeProjectSlug(appName);
  const counterLabel = config.counterLabel.trim() || 'Counter';
  const websiteTitle = config.websiteTitle.trim() || 'My Website';
  const stepSize = config.stepSize;
  const allowNegative = config.allowNegative;
  const targetGoal = config.targetGoal;

  const categoryObj =
    CATEGORY_OPTIONS.find((item) => item.value === config.carCategory) ?? CATEGORY_OPTIONS[0];

  const settingsGradleKts = `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "${escapeKotlinString(projectSlug)}"
include(":app")
`;

  const rootBuildGradleKts = `plugins {
    id("com.android.application") version "8.5.2" apply false
    id("org.jetbrains.kotlin.android") version "1.9.24" apply false
}
`;

  const gradleProperties = `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
android.nonTransitiveRClass=true
kotlin.code.style=official
`;

  const gitignore = `# Gradle & build outputs
.gradle/
build/
app/build/
*.apk
*.aab
*.ap_
*.dex

# Local configuration
local.properties

# Android Studio / IntelliJ
.idea/
*.iml
captures/
.externalNativeBuild/
.cxx/

# OS files
.DS_Store
Thumbs.db
`;

  const githubWorkflowYml = `name: Build & Release Android Auto APK

on:
  push:
    branches: [ "main", "master" ]
  workflow_dispatch:

permissions:
  contents: write

jobs:
  build-and-release:
    name: Build & Publish APK
    runs-on: ubuntu-latest

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up JDK 17 (Temurin)
        uses: actions/setup-java@v4
        with:
          distribution: 'temurin'
          java-version: '17'

      - name: Set up Android SDK
        uses: android-actions/setup-android@v4

      - name: Install Android SDK Platform 34 & Build Tools
        run: sdkmanager "platforms;android-34" "build-tools;34.0.0" > /dev/null

      - name: Set up Gradle 8.7
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '8.7'

      - name: Build Debug APK (auto-versioned)
        run: |
          gradle assembleDebug --no-daemon \\
            -PappVersionCode=\${{ github.run_number }} \\
            -PappVersionName=1.0.\${{ github.run_number }}

      - name: Rename APK with version number
        run: |
          cp app/build/outputs/apk/debug/app-debug.apk \\
            app/build/outputs/apk/debug/${projectSlug}-v1.0.\${{ github.run_number }}.apk

      - name: Upload APK as Workflow Artifact
        uses: actions/upload-artifact@v4
        with:
          name: ${projectSlug}-v1.0.\${{ github.run_number }}
          path: app/build/outputs/apk/debug/${projectSlug}-v1.0.\${{ github.run_number }}.apk
          if-no-files-found: error

      - name: Create GitHub Release with new APK
        uses: softprops/action-gh-release@v2
        with:
          tag_name: v1.0.\${{ github.run_number }}
          name: ${appName} v1.0.\${{ github.run_number }}
          body: |
            Automated Android Auto APK build from commit \`\${{ github.sha }}\`.
            Download and install \`${projectSlug}-v1.0.\${{ github.run_number }}.apk\` on your Android phone.
          files: app/build/outputs/apk/debug/${projectSlug}-v1.0.\${{ github.run_number }}.apk
          draft: false
          prerelease: false
`;

  const appBuildGradleKts = `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "${pkg}"
    compileSdk = 34

    defaultConfig {
        applicationId = "${pkg}"
        minSdk = 23
        targetSdk = 34
        versionCode = (project.findProperty("appVersionCode") as? String)?.toIntOrNull() ?: 1
        versionName = (project.findProperty("appVersionName") as? String) ?: "1.0.0"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    // Android for Cars App Library (1.4.0+ includes stable TabTemplate)
    implementation("androidx.car.app:app:1.4.0")
    // Testing helper for unit-testing Car App screens locally
    testImplementation("androidx.car.app:app-testing:1.4.0")
}
`;

  const proguardRules = `# Keep CarAppService entry points if you enable R8/ProGuard for release builds
-keep class * extends androidx.car.app.CarAppService { *; }
`;

  const mainActivityKt = `package ${pkg}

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

/**
 * Companion phone screen using zero extra UI dependencies.
 * Reads and writes the exact same SharedPreferences as Android Auto MainTabScreen.
 */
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
            text = "${escapeKotlinString(appName)}"
            setTextColor(Color.parseColor("#E6EDF3"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 24f)
            typeface = Typeface.DEFAULT_BOLD
            gravity = Gravity.CENTER
        }

        val subtitle = TextView(this).apply {
            text = "${escapeKotlinString(counterLabel)}"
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

        val minusButton = createStyledButton("-${stepSize}", "#212733", "#E6EDF3").apply {
            setOnClickListener {
                val next = getCount() - STEP_SIZE
                saveCount(${allowNegative ? 'next' : 'next.coerceAtLeast(0)'})
            }
        }

        val plusButton = createStyledButton("+${stepSize}", "#2563EB", "#FFFFFF").apply {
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

        val websiteButton = createStyledButton("Open ${escapeKotlinString(websiteTitle)}", "#1E3A8A", "#FFFFFF").apply {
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
        goalText.text = ${
          targetGoal !== null && targetGoal > 0
            ? `if (current >= ${targetGoal}) "Goal reached (${targetGoal})" else "Goal: ${targetGoal} (\${(${targetGoal} - current).coerceAtLeast(0)} remaining)"`
            : `"Step size: ±${stepSize}"`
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
        private const val STEP_SIZE = ${stepSize}
        private const val WEBSITE_URL = "${escapeKotlinString(safeUrl)}"
    }
}
`;

  const mainTabScreenKt = `package ${pkg}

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

/**
 * Root two-tab Android Auto screen using Car App Library TabTemplate (API Level 6+).
 *
 * Host rules respected here:
 * 1. TabTemplate supports 2-4 tabs, each with both an icon and a short label.
 * 2. Child template headers inside TabContents are omitted (the tab bar owns that area).
 * 3. Counter tab uses ListTemplate because clickable Rows are ALLOWED in ItemList
 *    (whereas Rows inside a PaneTemplate must never have setOnClickListener).
 * 4. Website tab uses PaneTemplate + ParkedOnlyOnClickListener to open your URL on the
 *    phone browser only when parked (embedded WebViews are not allowed on Android Auto).
 */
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
        val goalLine = ${
          targetGoal !== null && targetGoal > 0
            ? `if (count >= ${targetGoal}) "Goal reached (${targetGoal})" else "Goal: ${targetGoal} (\${(${targetGoal} - count).coerceAtLeast(0)} remaining)"`
            : `"Step size: ±${stepSize}"`
        }

        val itemList = ItemList.Builder()
            .addItem(
                Row.Builder()
                    .setTitle("${escapeKotlinString(counterLabel)}: $count")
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
                    .addText(${
                      allowNegative
                        ? `"Decrease count by $STEP_SIZE"`
                        : `if (count > 0) "Decrease count by $STEP_SIZE" else "Already at 0"`
                    })
                    .setOnClickListener {
                        val next = count - STEP_SIZE
                        updateCount(${allowNegative ? 'next' : 'next.coerceAtLeast(0)'})
                    }
                    .build()
            )
            .addItem(
                Row.Builder()
                    .setTitle("Reset counter")
                    .addText("Set ${escapeKotlinString(counterLabel)} back to 0")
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
                    .setTitle("${escapeKotlinString(websiteTitle)}")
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
        private const val STEP_SIZE = ${stepSize}
        private const val WEBSITE_URL = "${escapeKotlinString(safeUrl)}"
    }
}
`;

  const serviceKt = `package ${pkg}

import android.content.pm.ApplicationInfo
import androidx.car.app.CarAppService
import androidx.car.app.Session
import androidx.car.app.validation.HostValidator

/**
 * Entry point invoked by the Android Auto host.
 */
class CounterCarAppService : CarAppService() {

    override fun createHostValidator(): HostValidator {
        val isDebuggable = (applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE) != 0
        return if (isDebuggable) {
            HostValidator.ALLOW_ALL_HOSTS_VALIDATOR
        } else {
            // For production releases, validate official Android Auto hosts:
            HostValidator.Builder(applicationContext)
                .addAllowedHosts(androidx.car.app.R.array.hosts_allowlist_sample)
                .build()
        }
    }

    override fun onCreateSession(): Session {
        return CounterSession()
    }
}
`;

  const sessionKt = `package ${pkg}

import android.content.Intent
import androidx.car.app.Screen
import androidx.car.app.Session

/**
 * Manages the car screen lifecycle for each connected session.
 */
class CounterSession : Session() {
    override fun onCreateScreen(intent: Intent): Screen {
        return MainTabScreen(carContext)
    }
}
`;

  const manifestXml = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-permission android:name="android.permission.INTERNET" />

    <application
        android:allowBackup="true"
        android:icon="@drawable/ic_launcher"
        android:label="@string/app_name"
        android:supportsRtl="true"
        android:theme="@android:style/Theme.DeviceDefault.DayNight">

        <!-- Phone launcher activity -->
        <activity
            android:name=".MainActivity"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <!-- Required for Android Auto to discover your templated app -->
        <meta-data
            android:name="com.google.android.gms.car.application"
            android:resource="@xml/automotive_app_desc" />

        <!-- Car API Level 6 is required for stable TabTemplate support -->
        <meta-data
            android:name="androidx.car.app.minCarApiLevel"
            android:value="6" />

        <service
            android:name=".CounterCarAppService"
            android:exported="true">
            <intent-filter>
                <action android:name="androidx.car.app.CarAppService" />
                <category android:name="${categoryObj.manifestValue}" />
            </intent-filter>
        </service>
    </application>

</manifest>
`;

  const stringsXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">${escapeXml(appName)}</string>
</resources>
`;

  const autoDescXml = `<?xml version="1.0" encoding="utf-8"?>
<automotiveApp>
    <uses name="template" />
</automotiveApp>
`;

  const launcherIconXml = `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <path
        android:fillColor="#2563EB"
        android:pathData="M24,8h60c8.84,0 16,7.16 16,16v60c0,8.84 -7.16,16 -16,16H24c-8.84,0 -16,-7.16 -16,-16V24c0,-8.84 7.16,-16 16,-16z" />
    <path
        android:fillColor="#FFFFFF"
        android:pathData="M50,30h8v20h20v8H58v20h-8V58H30v-8h20V30z" />
</vector>
`;

  const counterIconXml = `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp"
    android:height="24dp"
    android:viewportWidth="24"
    android:viewportHeight="24">
    <path
        android:fillColor="#FFFFFF"
        android:pathData="M19,3H5C3.9,3 3,3.9 3,5v14c0,1.1 0.9,2 2,2h14c1.1,0 2,-0.9 2,-2V5C21,3.9 20.1,3 19,3zM17,13h-4v4h-2v-4H7v-2h4V7h2v4h4V13z" />
</vector>
`;

  const websiteIconXml = `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp"
    android:height="24dp"
    android:viewportWidth="24"
    android:viewportHeight="24">
    <path
        android:fillColor="#FFFFFF"
        android:pathData="M12,2C6.48,2 2,6.48 2,12s4.48,10 10,10 10,-4.48 10,-10S17.52,2 12,2zM11,19.93c-3.95,-0.49 -7,-3.85 -7,-7.93 0,-0.62 0.08,-1.21 0.21,-1.79L9,15v1c0,1.1 0.9,2 2,2v1.93zM17.9,17.39c-0.26,-0.81 -1,-1.39 -1.9,-1.39h-1v-3c0,-0.55 -0.45,-1 -1,-1H8v-2h2c0.55,0 1,-0.45 1,-1V7h2c1.1,0 2,-0.9 2,-2v-0.41c2.93,1.19 5,4.06 5,7.41 0,2.08 -0.8,3.97 -2.1,5.39z" />
</vector>
`;

  const readme = `# ${appName} — Android Auto Two-Tab App

Complete standalone Android Gradle project ready for **GitHub + GitHub Actions APK builds** or **Android Studio**.

- **Package ID:** \`${pkg}\`
- **Category:** \`${categoryObj.manifestValue}\`
- **Counter Label:** ${counterLabel} (step ±${stepSize})
- **Website URL:** ${safeUrl}

## Option 1: Build Your APK Automatically on GitHub (No Local Setup)
1. Extract this ZIP into a new folder.
2. Create a new repository on GitHub (for example, \`${projectSlug}\`).
3. Push all files—**including the hidden \`.github\` folder and \`.gitignore\`**—to your \`main\` branch:
   \`\`\`bash
   git init
   git add .
   git commit -m "Initial Android Auto two-tab app"
   git branch -M main
   git remote add origin https://github.com/<your-username>/${projectSlug}.git
   git push -u origin main
   \`\`\`
4. Open the **Actions** tab in your GitHub repository.
5. Wait for **Build Android APK** to finish (green checkmark).
6. Click the completed workflow run → **Artifacts** → download **${projectSlug}-debug-apk**.
7. Unzip and install \`app-debug.apk\` on your Android phone.

> GitHub Actions uses Gradle 8.7 via \`gradle/actions/setup-gradle@v4\`, so no local \`gradlew.jar\` binary is needed.

## Option 2: Open in Android Studio
1. Extract this ZIP.
2. In Android Studio, click **Open** and select the extracted root folder.
3. Wait for Gradle Sync to complete, then click **Run** (or **Build → Build APK(s)**).

## Test in Android Auto
1. On your phone, open **Android Auto settings** → tap **Version** 10 times to unlock Developer Mode.
2. Open the three-dot menu → **Developer settings** → enable **Unknown sources**.
3. For desktop testing, tap **Start head unit server** and run:
   \`\`\`bash
   adb forward tcp:5277 tcp:5277
   $ANDROID_HOME/extras/google/auto/desktop-head-unit
   \`\`\`

## Important Platform Notes
- **Counter Tab (\`ListTemplate\`)**: Uses \`ListTemplate\` instead of \`PaneTemplate\` because Android Auto forbids click listeners on \`Row\` items inside a \`Pane\`. All rows (\`+${stepSize}\`, \`-${stepSize}\`, and \`Reset counter\`) work safely on real head units and sync with the phone app via \`SharedPreferences\`.
- **Website Tab (\`PaneTemplate\`)**: Embedded \`WebView\` widgets are blocked on Android Auto templated screens. Tapping **Open on Phone** uses \`ParkedOnlyOnClickListener\` so your URL opens in the phone browser only while parked.
`;

  return [
    {
      id: 'github-workflow',
      filename: 'build-apk.yml',
      projectPath: '.github/workflows/build-apk.yml',
      language: 'yaml',
      title: 'build-apk.yml',
      content: githubWorkflowYml,
      note: 'Automatically builds app-debug.apk on every push to GitHub using JDK 17, Android SDK 34, and Gradle 8.7 (no gradlew.jar binary required). Download the APK from the repository Actions tab.',
    },
    {
      id: 'settings-gradle',
      filename: 'settings.gradle.kts',
      projectPath: 'settings.gradle.kts',
      language: 'gradle',
      title: 'settings.gradle.kts',
      content: settingsGradleKts,
      note: 'Root Gradle settings declaring Google/Maven Central repositories and including the :app module.',
    },
    {
      id: 'root-gradle',
      filename: 'build.gradle.kts',
      projectPath: 'build.gradle.kts',
      language: 'gradle',
      title: 'build.gradle.kts',
      content: rootBuildGradleKts,
      note: 'Pins Android Gradle Plugin 8.5.2 and Kotlin 1.9.24 cleanly for JDK 17 and compileSdk 34.',
    },
    {
      id: 'gradle-props',
      filename: 'gradle.properties',
      projectPath: 'gradle.properties',
      language: 'properties',
      title: 'gradle.properties',
      content: gradleProperties,
      note: 'Enables AndroidX, non-transitive R classes, and UTF-8 Gradle JVM memory limits.',
    },
    {
      id: 'gitignore',
      filename: '.gitignore',
      projectPath: '.gitignore',
      language: 'text',
      title: '.gitignore',
      content: gitignore,
      note: 'Keeps build artifacts, APKs, and local Android Studio IDE files out of your GitHub repository.',
    },
    {
      id: 'app-gradle',
      filename: 'app/build.gradle.kts',
      projectPath: 'app/build.gradle.kts',
      language: 'gradle',
      title: 'app/build.gradle.kts',
      content: appBuildGradleKts,
      note: 'App module config with androidx.car.app:app:1.4.0 (stable TabTemplate), minSdk 23, and targetSdk 34.',
    },
    {
      id: 'proguard',
      filename: 'proguard-rules.pro',
      projectPath: 'app/proguard-rules.pro',
      language: 'text',
      title: 'app/proguard-rules.pro',
      content: proguardRules,
      note: 'Prevents R8 from stripping CarAppService subclasses if you enable minification later.',
    },
    {
      id: 'main-tab-screen',
      filename: 'MainTabScreen.kt',
      projectPath: `app/src/main/java/${pkgPath}/MainTabScreen.kt`,
      language: 'kotlin',
      title: 'MainTabScreen.kt',
      content: mainTabScreenKt,
      note: 'Uses TabTemplate (API 6+) with ListTemplate for the Counter tab (because Android Auto forbids click listeners on Pane rows) and PaneTemplate + ParkedOnlyOnClickListener for the Website tab.',
    },
    {
      id: 'main-activity',
      filename: 'MainActivity.kt',
      projectPath: `app/src/main/java/${pkgPath}/MainActivity.kt`,
      language: 'kotlin',
      title: 'MainActivity.kt',
      content: mainActivityKt,
      note: 'Companion phone screen built with core Android widgets (zero extra dependencies) so the APK installs with a launcher icon and syncs the counter with Android Auto via SharedPreferences.',
    },
    {
      id: 'car-service',
      filename: 'CounterCarAppService.kt',
      projectPath: `app/src/main/java/${pkgPath}/CounterCarAppService.kt`,
      language: 'kotlin',
      title: 'CounterCarAppService.kt',
      content: serviceKt,
      note: 'Uses ALLOW_ALL_HOSTS_VALIDATOR only in debuggable builds and switches to hosts_allowlist_sample in release builds.',
    },
    {
      id: 'car-session',
      filename: 'CounterSession.kt',
      projectPath: `app/src/main/java/${pkgPath}/CounterSession.kt`,
      language: 'kotlin',
      title: 'CounterSession.kt',
      content: sessionKt,
      note: 'Creates MainTabScreen whenever the Android Auto head unit connects to your phone.',
    },
    {
      id: 'manifest',
      filename: 'AndroidManifest.xml',
      projectPath: 'app/src/main/AndroidManifest.xml',
      language: 'xml',
      title: 'AndroidManifest.xml',
      content: manifestXml,
      note: `Registers both the phone MainActivity launcher and CounterCarAppService with minCarApiLevel=6 and ${categoryObj.manifestValue}.`,
    },
    {
      id: 'strings-xml',
      filename: 'strings.xml',
      projectPath: 'app/src/main/res/values/strings.xml',
      language: 'xml',
      title: 'strings.xml',
      content: stringsXml,
      note: 'Stores your app display name cleanly as an Android string resource.',
    },
    {
      id: 'auto-desc',
      filename: 'automotive_app_desc.xml',
      projectPath: 'app/src/main/res/xml/automotive_app_desc.xml',
      language: 'xml',
      title: 'automotive_app_desc.xml',
      content: autoDescXml,
      note: 'Declares template support so Android Auto recognizes your app in the car launcher.',
    },
    {
      id: 'icon-launcher',
      filename: 'ic_launcher.xml',
      projectPath: 'app/src/main/res/drawable/ic_launcher.xml',
      language: 'xml',
      title: 'ic_launcher.xml',
      content: launcherIconXml,
      note: 'Single vector launcher icon compatible with Android 6.0 (API 23) through Android 15 with no missing PNG density buckets.',
    },
    {
      id: 'icon-counter',
      filename: 'ic_tab_counter.xml',
      projectPath: 'app/src/main/res/drawable/ic_tab_counter.xml',
      language: 'xml',
      title: 'ic_tab_counter.xml',
      content: counterIconXml,
      note: 'Monochrome vector drawable used by the Counter tab icon in TabTemplate.',
    },
    {
      id: 'icon-website',
      filename: 'ic_tab_website.xml',
      projectPath: 'app/src/main/res/drawable/ic_tab_website.xml',
      language: 'xml',
      title: 'ic_tab_website.xml',
      content: websiteIconXml,
      note: 'Monochrome vector drawable used by the Website tab icon in TabTemplate.',
    },
    {
      id: 'readme',
      filename: 'README.md',
      projectPath: 'README.md',
      language: 'markdown',
      title: 'README.md',
      content: readme,
      note: 'Step-by-step GitHub push, Actions APK download, Android Studio, and DHU testing instructions.',
    },
  ];
}
