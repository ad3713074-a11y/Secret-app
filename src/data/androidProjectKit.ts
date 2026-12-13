export interface AndroidKitFile {
  path: string;
  language: string;
  description: string;
  content: string;
}

export const ANDROID_PROJECT_FILES: AndroidKitFile[] = [
  {
    path: 'app/build.gradle.kts',
    language: 'kotlin',
    description: 'Android Studio Gradle configuration with Jetpack Compose, Media3 ExoPlayer, Firebase Auth, and Cloud Firestore.',
    content: `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
    id("com.google.gms.google-services")
}

android {
    namespace = "com.secretmusic.app"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.secretmusic.app"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"
        buildConfigField("String", "API_BASE_URL", "\\"https://your-secret-music-backend.run.app\\"")
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}

dependencies {
    implementation(platform("androidx.compose:compose-bom:2025.02.00"))
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.navigation:navigation-compose:2.8.7")
    implementation("io.coil-kt:coil-compose:2.7.0")

    // Media3 ExoPlayer + Background Playback + Lock-Screen Notification Controls
    implementation("androidx.media3:media3-exoplayer:1.5.1")
    implementation("androidx.media3:media3-session:1.5.1")
    implementation("androidx.media3:media3-ui:1.5.1")

    // Firebase Auth + Cloud Firestore
    implementation(platform("com.google.firebase:firebase-bom:33.9.0"))
    implementation("com.google.firebase:firebase-auth-ktx")
    implementation("com.google.firebase:firebase-firestore-ktx")

    // Networking
    implementation("com.squareup.retrofit2:retrofit:2.11.0")
    implementation("com.squareup.retrofit2:converter-gson:2.11.0")
}`,
  },
  {
    path: 'app/src/main/java/com/secretmusic/app/player/SecretPlaybackService.kt',
    language: 'kotlin',
    description: 'Android Media3 MediaSessionService providing background playback, lock-screen controls, and notification controls.',
    content: `package com.secretmusic.app.player

import androidx.media3.common.AudioAttributes
import androidx.media3.common.C
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.session.MediaSession
import androidx.media3.session.MediaSessionService

class SecretPlaybackService : MediaSessionService() {
    private var mediaSession: MediaSession? = null

    override fun onCreate() {
        super.onCreate()
        val audioAttributes = AudioAttributes.Builder()
            .setUsage(C.USAGE_MEDIA)
            .setContentType(C.AUDIO_CONTENT_TYPE_MUSIC)
            .build()

        val player = ExoPlayer.Builder(this)
            .setAudioAttributes(audioAttributes, true)
            .setHandleAudioBecomingNoisy(true)
            .build()

        mediaSession = MediaSession.Builder(this, player).build()
    }

    override fun onGetSession(controllerInfo: MediaSession.ControllerInfo): MediaSession? = mediaSession

    override fun onDestroy() {
        mediaSession?.run {
            player.release()
            release()
            mediaSession = null
        }
        super.onDestroy()
    }
}`,
  },
  {
    path: 'app/src/main/java/com/secretmusic/app/ui/theme/SecretTheme.kt',
    language: 'kotlin',
    description: 'Jetpack Compose Obsidian & Royal Violet dark theme tokens matching SECRET MUSIC.',
    content: `package com.secretmusic.app.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val ObsidianBg = Color(0xFF07050D)
val NocturneSurface = Color(0xFF110D1B)
val RoyalViolet = Color(0xFF9D5CFF)
val SoftLavender = Color(0xFFC69EFF)
val MistWhite = Color(0xFFF4F1FA)

private val SecretDarkScheme = darkColorScheme(
    primary = RoyalViolet,
    secondary = SoftLavender,
    background = ObsidianBg,
    surface = NocturneSurface,
    onPrimary = Color.White,
    onBackground = MistWhite,
    onSurface = MistWhite
)

@Composable
fun SecretMusicTheme(content: @Composable () -> Unit) {
    MaterialTheme(colorScheme = SecretDarkScheme, content = content)
}`,
  },
  {
    path: 'BUILD_AND_INSTALL_GUIDE.md',
    language: 'markdown',
    description: 'Firebase setup, Debug APK build commands, and Android device installation instructions.',
    content: `# SECRET MUSIC — Native Android Build & Install Guide

## 1. Prerequisites
- Android Studio Ladybug (2024.2+) or newer
- JDK 17 & Android SDK 35
- A running backend URL (point API_BASE_URL to your deployed SECRET MUSIC Express server)

## 2. Firebase Setup
1. Open https://console.firebase.google.com and create a project named "SECRET MUSIC".
2. Add an Android app with package name \`com.secretmusic.app\`.
3. Download \`google-services.json\` and place it in \`app/google-services.json\`.
4. Enable Authentication (Google / Email) and Cloud Firestore in Production Mode.

## 3. Build Debug APK
\`\`\`bash
./gradlew assembleDebug
\`\`\`
The APK will be generated at:
\`app/build/outputs/apk/debug/app-debug.apk\`

## 4. Install on Android Device
\`\`\`bash
adb install -r app/build/outputs/apk/debug/app-debug.apk
\`\`\`
Or copy \`app-debug.apk\` to your phone and open it with "Install unknown apps" enabled.`,
  },
];
