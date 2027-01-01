import { AppConfig, SetupStep } from '../types';

export const DEFAULT_CONFIG: AppConfig = {
  appName: 'AutoCounter',
  packageId: 'com.example.autocounter',
  counterLabel: 'Daily Stops',
  stepSize: 1,
  allowNegative: false,
  targetGoal: 12,
  websiteTitle: 'My Website',
  websiteUrl: 'https://example.com',
  carCategory: 'IOT',
};

export const STORAGE_KEYS = {
  config: 'autocounter_studio_config_v1',
  count: 'autocounter_studio_count_v1',
  events: 'autocounter_studio_events_v1',
  checklist: 'autocounter_studio_checklist_v1',
};

export const CATEGORY_OPTIONS = [
  {
    value: 'IOT' as const,
    label: 'IoT (Internet of Things)',
    manifestValue: 'androidx.car.app.category.IOT',
    note: 'Best starting category for utility prototypes on the Desktop Head Unit.',
  },
  {
    value: 'POI' as const,
    label: 'POI (Point of Interest)',
    manifestValue: 'androidx.car.app.category.POI',
    note: 'Use when your counter or website relates to locations, stops, or parking.',
  },
  {
    value: 'NAVIGATION' as const,
    label: 'Navigation',
    manifestValue: 'androidx.car.app.category.NAVIGATION',
    note: 'Requires real turn-by-turn navigation features for Play Store approval.',
  },
];

export function validateWebsiteUrl(rawUrl: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return {
      valid: false,
      normalized: '',
      error: 'Enter a website URL starting with https:// or http://.',
    };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return {
        valid: false,
        normalized: trimmed,
        error: 'Only https:// or http:// website links are allowed.',
      };
    }
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return {
        valid: false,
        normalized: trimmed,
        error: 'Enter a complete domain name (for example, https://example.com).',
      };
    }
    return {
      valid: true,
      normalized: parsed.toString(),
    };
  } catch {
    return {
      valid: false,
      normalized: trimmed,
      error: 'Invalid URL format. Include https:// before your domain.',
    };
  }
}

export function validatePackageId(pkg: string): { valid: boolean; error?: string } {
  const trimmed = pkg.trim();
  const pattern = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/;
  if (!pattern.test(trimmed)) {
    return {
      valid: false,
      error: 'Use lowercase dot-separated segments (e.g., com.example.autocounter).',
    };
  }
  return { valid: true };
}

export const SETUP_STEPS: SetupStep[] = [
  {
    id: 'download-zip',
    section: '01. Download & Push to GitHub',
    title: 'Download the complete project ZIP and extract it',
    description:
      'Click "Download Bundle" in the top bar. The ZIP already contains root Gradle files, a companion phone screen (MainActivity.kt), Android Auto templates, launcher icons, and the GitHub Actions workflow.',
  },
  {
    id: 'create-gh-repo',
    section: '01. Download & Push to GitHub',
    title: 'Create an empty repository on GitHub and push all files',
    description:
      'Make sure hidden files (.github/workflows/build-apk.yml and .gitignore) are included when you push to the main branch.',
    command: 'git init && git add . && git commit -m "Initial Android Auto app" && git branch -M main',
  },
  {
    id: 'run-gh-actions',
    section: '02. Build Your APK on GitHub Actions',
    title: 'Open the Actions tab and wait for Build Android APK',
    description:
      'GitHub Actions installs JDK 17, Android SDK 34, and Gradle 8.7 automatically—no local Android Studio or gradlew.jar needed—and runs gradle assembleDebug.',
    command: 'gradle assembleDebug --no-daemon',
  },
  {
    id: 'download-apk',
    section: '02. Build Your APK on GitHub Actions',
    title: 'Download app-debug.apk from workflow Artifacts',
    description:
      'Click the completed green workflow run, scroll to Artifacts, download the debug APK zip, unzip it, and install app-debug.apk on your Android phone.',
  },
  {
    id: 'phone-dev-mode',
    section: '03. Enable Android Auto Testing on Your Phone',
    title: 'Unlock Android Auto Developer Mode & Unknown sources',
    description:
      'Open Android Auto settings on your phone, tap the Version line 10 times to unlock Developer Mode, then open the top-right menu → Developer settings → enable Unknown sources.',
  },
  {
    id: 'start-dhu-server',
    section: '03. Enable Android Auto Testing on Your Phone',
    title: 'Start head unit server and connect Desktop Head Unit (optional)',
    description:
      'To test on your computer before plugging into a car, tap "Start head unit server" on the phone, forward port 5277 over ADB, and launch desktop-head-unit.',
    command: 'adb forward tcp:5277 tcp:5277 && $ANDROID_HOME/extras/google/auto/desktop-head-unit',
  },
  {
    id: 'android-studio-alt',
    section: '04. Optional Local Build & Play Store Review',
    title: 'Or open directly in Android Studio',
    description:
      'You can also open the extracted folder directly in Android Studio (JDK 17, compileSdk 34) to run on a phone or edit layouts locally.',
  },
  {
    id: 'play-compliance',
    section: '04. Optional Local Build & Play Store Review',
    title: 'Confirm category eligibility before Play Store release',
    description:
      'Google Play restricts templated Android Auto apps to approved categories (Navigation, POI, IoT, Weather, Communication) and prohibits WebViews on car screens. Use ParkedOnlyOnClickListener for website handoff.',
  },
];
