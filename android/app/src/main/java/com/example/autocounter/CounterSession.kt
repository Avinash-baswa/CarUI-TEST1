package com.example.autocounter

import android.content.Intent
import androidx.car.app.Screen
import androidx.car.app.Session

class CounterSession : Session() {
    override fun onCreateScreen(intent: Intent): Screen {
        return MainTabScreen(carContext)
    }
}
