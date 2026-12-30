import java.security.KeyStore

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

// A key that stays the same, so a new build installs over the old one. It is not in the repository:
// the build that publishes the app is handed it.
val signingFile = System.getenv("SIGNING_KEYSTORE")
val signingPassword = System.getenv("SIGNING_PASSWORD").orEmpty()

android {
    if (signingFile != null) {
        val store = KeyStore.getInstance("PKCS12")
        file(signingFile).inputStream().use { store.load(it, signingPassword.toCharArray()) }
        val fixed =
            signingConfigs.create("fixed") {
                storeFile = file(signingFile)
                storeType = "pkcs12"
                storePassword = signingPassword
                keyPassword = signingPassword
                // Whatever the tool that made the key called it.
                keyAlias = store.aliases().asSequence().first { store.isKeyEntry(it) }
            }
        buildTypes.getByName("release").signingConfig = fixed
    }
    sourceSets["main"].assets.srcDir(layout.buildDirectory.dir("webAssets"))
    namespace = "io.github.repturret.lyrics"
    compileSdk = 36
    buildToolsVersion = "36.0.0"

    defaultConfig {
        applicationId = "io.github.repturret.lyrics"
        minSdk = 26
        targetSdk = 36
        // An update has to be at least the version it replaces.
        versionCode = 10 + (System.getenv("GITHUB_RUN_NUMBER")?.toInt() ?: 0)
        versionName = "0.4"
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
