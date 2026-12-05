
package expo.modules.dawnalarm

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build

class AlarmTimeoutReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent?) {
        val sessionId =
            intent?.getStringExtra("sessionId") ?: return

        // Ignore this timeout if its session has already been dismissed.
        val activeSessionId =
            DawnAlarmScheduler.getActiveSessionId(context)

        if (activeSessionId != sessionId) {
            return
        }

        // Resume ringing for the active puzzle session.
        val serviceIntent = Intent(
            context,
            DawnAlarmService::class.java
        ).apply {
            action = DawnAlarmService.ACTION_RESUME
            putExtra("sessionId", sessionId)
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            context.startForegroundService(serviceIntent)
        } else {
            context.startService(serviceIntent)
        }
    }
}