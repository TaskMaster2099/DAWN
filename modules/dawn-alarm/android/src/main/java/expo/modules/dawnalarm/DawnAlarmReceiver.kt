package expo.modules.dawnalarm

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build

class DawnAlarmReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent?) {
        val alarmId = intent?.getStringExtra("alarmId") ?: return
        val alarmName = intent?.getStringExtra("alarmName") ?: "Alarm"
        val soundId = intent.getStringExtra("soundId") ?: "alarm"
        val alarmVolume = intent.getFloatExtra("alarmVolume", 1.0f)
            .coerceIn(0.0f, 1.0f)
        val hour = intent.getIntExtra("hour", -1)
        val minute = intent.getIntExtra("minute", -1)
        val days = intent.getIntArrayExtra("days") ?: intArrayOf()

        // Register this alarm with the active puzzle session.
        val session = DawnAlarmScheduler.registerAlarmOccurrence(
            context,
            alarmId
        )

        // Start or update the alarm service.
        val serviceIntent = Intent(
            context,
            DawnAlarmService::class.java
        ).apply {
            action = DawnAlarmService.ACTION_NEW_ALARM
            putExtra("alarmId", alarmId)
            putExtra("sessionId", session.sessionId)
            putExtra("isNewSession", session.isNewSession)
            putExtra("alarmName", alarmName)
            putExtra("soundId", soundId)
            putExtra("alarmVolume", alarmVolume)
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            context.startForegroundService(serviceIntent)
        } else {
            context.startService(serviceIntent)
        }

        // Only repeat alarms that have selected weekdays.
        if (
            days.isNotEmpty() &&
            hour in 0..23 &&
            minute in 0..59
        ) {
            DawnAlarmScheduler.scheduleNextOccurrence(
                context,
                alarmId,
                hour,
                minute,
                days,
                alarmName,
                soundId,
                alarmVolume
            )
        }
    }
}