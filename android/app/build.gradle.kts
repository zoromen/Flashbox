import org.gradle.api.tasks.Sync

plugins {
    id("com.android.application")
}

val webAssets = layout.buildDirectory.dir("generated/flashboxAssets")
val copyWebAssets by tasks.registering(Sync::class) {
    val webRoot = rootProject.projectDir.parentFile
    from(webRoot) {
        include("index.html", "styles.css", "manifest.webmanifest", "icon.svg")
        include("src/**")
        include("vendor/ruffle/**")
    }
    into(webAssets)
}

android {
    namespace = "com.flashbox.mobile"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.flashbox.mobile"
        minSdk = 23
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"
    }

    sourceSets.getByName("main").assets.srcDir(webAssets)
}

tasks.named("preBuild").configure {
    dependsOn(copyWebAssets)
}
