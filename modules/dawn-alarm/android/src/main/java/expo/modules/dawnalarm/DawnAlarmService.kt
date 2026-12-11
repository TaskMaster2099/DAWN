
package expo.modules.dawnalarm

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.net.Uri
import android.os.Build
import android.os.IBinder
import android.util.Log

class DawnAlarmService : Service() {

    private var mediaPlayer: MediaPlayer? = null
    private var currentSessionId: String? = null
    private var currentAlarmName: String = "Alarm"
    private var currentSoundId: String = "alarm"
    private var alarmVolume: Float = 1.0f

    companion object {
        const val CHANNEL_ID = "dawn-active-alarm-v2"
        const val NOTIFICATION_ID = 2001

        const val ACTION_STOP =
            "expo.modules.dawnalarm.STOP_ALARM"

        const val ACTION_PAUSE =
            "expo.modules.dawnalarm.PAUSE_ALARM"

        const val ACTION_RESUME =
            "expo.modules.dawnalarm.RESUME_ALARM"

        const val ACTION_NEW_ALARM =
            "expo.modules.dawnalarm.NEW_ALARM"

        const val TAG = "DawnAlarmService"
    }

    override fun onCreate() {
        super.onCreate()
        createNotificationChannel()
    }

    override fun onStartCommand(
        intent: Intent?,
        flags: Int,
        startId: Int
    ): Int {

        // Stop only the session that requested dismissal.
        if (intent?.action == ACTION_STOP) {
            val requestedSessionId =
                intent.getStringExtra("sessionId")

            // Ignore requests from an older session.
            if (
                requestedSessionId != null &&
                requestedSessionId != currentSessionId
            ) {
                Log.d(TAG, "Ignoring stop request for an inactive session.")
                return START_NOT_STICKY
            }

            stopAlarm()
            currentSessionId = null
            return START_NOT_STICKY
        }

        // An alarm occurrence has arrived.
        if (intent?.action == ACTION_NEW_ALARM) {
            val incomingSessionId =
                intent.getStringExtra("sessionId")

            val isNewSession =
                intent.getBooleanExtra("isNewSession", false)

            currentAlarmName =
                intent.getStringExtra("alarmName") ?: "Alarm"
            
            currentSoundId =
                intent.getStringExtra("soundId") ?: "alarm"
            
            alarmVolume = intent.getFloatExtra("alarmVolume", 1.0f)
                .coerceIn(0.0f, 1.0f)

            if (incomingSessionId != null) {
                currentSessionId = incomingSessionId
            }

            startForeground(
                NOTIFICATION_ID,
                buildNotification(
                    if (isNewSession) {
                        "Your alarm is ringing."
                    } else {
                        "Another alarm joined your active puzzle."
                    }
                )
            )

            // Only start sound for a genuinely new session.
            // Existing sessions may already be paused for a puzzle.
            if (isNewSession) {
                startAlarmPlayback()
            }

            return START_STICKY
        }

        // Remember the session ID for pause/resume requests.
        currentSessionId =
            intent?.getStringExtra("sessionId") ?: currentSessionId

        // Temporarily stop the sound while solving the puzzle.
        if (intent?.action == ACTION_PAUSE) {
            pauseAlarmPlayback()
            updateNotification(
                "Solve your puzzle before time runs out."
            )
            return START_NOT_STICKY
        }

        // Resume ringing when the puzzle countdown expires.
        if (intent?.action == ACTION_RESUME) {
            startForeground(
                NOTIFICATION_ID,
                buildNotification("Your alarm is ringing again.")
            )

            startAlarmPlayback()
            return START_STICKY
        }

        // Normal startup fallback.
        startForeground(
            NOTIFICATION_ID,
            buildNotification("Your alarm is ringing.")
        )

        startAlarmPlayback()

        return START_STICKY
    }

    private fun startAlarmPlayback() {
        if (mediaPlayer != null) return

        try {
            val audioAttributes = AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_ALARM)
                .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                .build()

            val soundResourceId = resources.getIdentifier(
                currentSoundId,
                "raw",
                packageName
            )

            if (soundResourceId == 0) {
                Log.e(TAG, "Sound resource not found: $currentSoundId")
                updateNotification("ERROR: Sound not found")
                return
            }

            mediaPlayer = MediaPlayer.create(
                this,
                soundResourceId,
                audioAttributes,
                0
            )

            if (mediaPlayer == null) {
                Log.e(TAG, "MediaPlayer could not load R.raw.alarm")
                updateNotification("ERROR: Could not load audio")
            } else {
                mediaPlayer?.apply {
                    isLooping = true
                    setVolume(alarmVolume, alarmVolume)
                    start()
                }

                Log.d(TAG, "Custom alarm started successfully")
                updateNotification("Your alarm is ringing.")
            }

        } catch (error: Exception) {
            Log.e(TAG, "Failed to start alarm playback", error)
            updateNotification("ERROR: Alarm playback failed")
        }
    }

    private fun pauseAlarmPlayback() {
        mediaPlayer?.release()
        mediaPlayer = null

        Log.d(TAG, "Alarm audio temporarily paused")
    }

    private fun createNotificationPendingIntent(): PendingIntent? {
        val launchIntent = packageManager
            .getLaunchIntentForPackage(packageName)
            ?: return null

        val sessionId = currentSessionId ?: return null

        launchIntent.apply {
            action = Intent.ACTION_VIEW
            data = Uri.parse(
                "dawn://alarm/ringing?sessionId=${Uri.encode(sessionId)}"
            )

            addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK or
                    Intent.FLAG_ACTIVITY_CLEAR_TOP or
                    Intent.FLAG_ACTIVITY_SINGLE_TOP
            )
        }

        val flags = PendingIntent.FLAG_UPDATE_CURRENT or
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                PendingIntent.FLAG_IMMUTABLE
            } else {
                0
            }

        return PendingIntent.getActivity(
            this,
            2002,
            launchIntent,
            flags
        )
    }

    private fun buildNotification(message: String): Notification {
        val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Notification.Builder(this, CHANNEL_ID)
        } else {
            Notification.Builder(this)
                .setDefaults(0)
        }

        return builder
            .setContentTitle(currentAlarmName)
            .setContentText(message)
            .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
            .setContentIntent(createNotificationPendingIntent())
            .setOngoing(true)
            .setAutoCancel(false)
            .setPriority(Notification.PRIORITY_MAX)
            .build()
    }

    private fun updateNotification(message: String) {
        val manager = getSystemService(NotificationManager::class.java)
        manager.notify(NOTIFICATION_ID, buildNotification(message))
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "Active Dawn Alarm",
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                setSound(null, null)
                enableVibration(false)
            }

            getSystemService(NotificationManager::class.java)
                .createNotificationChannel(channel)
        }
    }

    private fun stopAlarm() {
        mediaPlayer?.release()
        mediaPlayer = null

        stopForeground(true)
        stopSelf()
    }

    override fun onDestroy() {
        mediaPlayer?.release()
        mediaPlayer = null
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null
}