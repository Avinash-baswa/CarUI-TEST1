# Keep CarAppService entry points if R8/ProGuard is enabled for release builds
-keep class * extends androidx.car.app.CarAppService { *; }
