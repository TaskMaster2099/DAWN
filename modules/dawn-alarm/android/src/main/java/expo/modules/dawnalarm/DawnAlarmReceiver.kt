
package expo.modules.dawnalarm

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build

class DawnAlarmReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent?) {
        val alarmId = intent?.getStringExtra("alarmId") ?: return
        val hour = intent.getIntExtra("hour", -1)
        val minute = intent.getIntExtra("minute", -1)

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
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            context.startForegroundService(serviceIntent)
        } else {
            context.startService(serviceIntent)
        }

        // Schedule this alarm again for tomorrow.
        if (hour in 0..23 && minute in 0..59) {
            DawnAlarmScheduler.scheduleNextOccurrence(
                context,
                alarmId,
                hour,
                minute
            )
        }
    }
}