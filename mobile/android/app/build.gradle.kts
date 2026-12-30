plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// The screen and the reading dictionary, from the web project.
val webDir = layout.projectDirectory.dir("../../web")
val webAssets = tasks.register<Sync>("webAssets") {
    val dictionary = webDir.dir("node_modules/kuromoji/dict")
    doFirst {
        require(dictionary.asFile.isDirectory) { "run `bun install` in mobile/web first" }
    }
    from(webDir.file("app.html"))
    from(dictionary) {
        into("dict")
        rename { it.removeSuffix(".gz") + ".bin" }
    }
    into(layout.buildDirectory.dir("webAssets"))
}
tasks.named("preBuild") { dependsOn(webAssets) }

android {
    sourceSets["main"].assets.srcDir(layout.buildDirectory.dir("webAssets"))
    namespace = "io.github.repturret.lyrics"
    compileSdk = 36
    buildToolsVersion = "36.0.0"

    defaultConfig {
        applicationId = "io.github.repturret.lyrics"
        minSdk = 26
        targetSdk = 36
        versionCode = 2
        versionName = "0.2"
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

kotlin {
    compilerOptions {
        jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17)
    }
}

dependencies {
    testImplementation("junit:junit:4.13.2")
    // The platform JSON classes are stubs off a device.
    testImplementation("org.json:json:20240303")
}
