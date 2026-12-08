import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  Animated
} from 'react-native';
import DawnAlarm from '../../modules/dawn-alarm/src';

const COLORS = {
  red: '#F44336',
  blue: '#2196F3',
  green: '#4CAF50',
  yellow: '#FFC107'
};

const COLOR_NAMES = Object.keys(COLORS);

const PUZZLE_TIMEOUT_MS = 130 * 1000;

function getRandomColor() {
  return COLOR_NAMES[
    Math.floor(Math.random() * COLOR_NAMES.length)
  ];
}

export default function RingingScreen({
  sessionId,
  onDismiss,
  onTryAgain
}) {
  const [sequence, setSequence] = useState(
    () => Array.from({length: 4}, getRandomColor)
  );

  const [userInput, setUserInput] = useState([]);
  const [phase, setPhase] = useState('intro');
  const [activeColor, setActiveColor] = useState(null);
  const [message, setMessage] = useState('Watch the sequence carefully.');
  const [timeRemaining, setTimeRemaining] = useState(PUZZLE_TIMEOUT_MS);
  const [timerKey, setTimerKey] = useState(0);
  const [attempts, setAttempts] = useState(1);
  const [countdownDuration, setCountdownDuration] = useState(PUZZLE_TIMEOUT_MS);
  const [hasPlayedIntro, setHasPlayedIntro] = useState(false);
  const [isFinalLevel, setIsFinalLevel] = useState(false);
  const overlayOpacity = useState(
    new Animated.Value(0)
  )[0];

  // Read the actual remaining time from Android's alarm timeout.
  useEffect(() => {
    // Fallback timer for platforms without the native Android timer.
    const fallbackDeadline = Date.now() + countdownDuration;

    const updateCountdown = () => {
      let remaining;

      if (Platform.OS === 'android') {
        remaining = DawnAlarm.getPuzzleTimeRemaining(sessionId);
      } else {
        remaining = Math.max(
          0,
          fallbackDeadline - Date.now()
        );
      }

      setTimeRemaining(remaining);
    };

    updateCountdown();

    const timer = setInterval(updateCountdown, 250);

    return () => clearInterval(timer);
  }, [timerKey, sessionId, countdownDuration]);

  // Handle the countdown reaching zero.
  useEffect(() => {
    if (
      timeRemaining <= 0 &&
      phase !== 'complete' &&
      phase !== 'expired' &&
      phase !== 'correct'
    ) {
      setActiveColor(null);
      setPhase('expired');
    }
  }, [timeRemaining, phase]);

  // Display the introduction only once.
  useEffect(() => {
    if (hasPlayedIntro) return;

    const timers = [];

    timers.push(
      setTimeout(() => {
        setPhase(current =>
          current === 'expired' ? current : 'ready'
        );
      }, 5500)
    );

    timers.push(
      setTimeout(() => {
        setPhase(current =>
          current === 'expired' ? current : 'set'
        );
      }, 7000)
    );

    timers.push(
      setTimeout(() => {
        setPhase(current =>
          current === 'expired' ? current : 'play'
        );
      }, 8500)
    );

    timers.push(
      setTimeout(() => {
        setPhase(current =>
          current === 'expired' ? current : 'showing'
        );
        setHasPlayedIntro(true);
      }, 10000)
    );

    return () => {
      timers.forEach(clearTimeout);
    };
  }, [hasPlayedIntro]);

  // Play the colour sequence.
  useEffect(() => {
    if (phase !== 'showing') return;

    setActiveColor(null);
    setMessage('Watch the sequence carefully.');

    const timers = [];

    sequence.forEach((color, index) => {
      const startTime = index * 800 + 300;

      timers.push(
        setTimeout(() => {
          setActiveColor(color);
        }, startTime)
      );

      timers.push(
        setTimeout(() => {
          setActiveColor(null);
        }, startTime + 500)
      );
    });

    // Allow the player to start tapping after the sequence.
    timers.push(
      setTimeout(() => {
        setPhase('input');
        setMessage('Your turn! Repeat the sequence.');
      }, sequence.length * 800 + 300)
    );

    return () => {
      timers.forEach(clearTimeout);
    };
  }, [phase, sequence]);

  // Replay the sequence after an incorrect answer.
  useEffect(() => {
    if (phase !== 'error') return;

    const timer = setTimeout(() => {
      Animated.timing(overlayOpacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true
      }).start(() => {
        setPhase('showing');
      });
    }, 1200);

    return () => clearTimeout(timer);
  }, [phase]);

  // Show success feedback after completing a level.
  useEffect(() => {
    if (phase !== 'correct') return;

    const timer = setTimeout(() => {
      Animated.timing(overlayOpacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true
      }).start(() => {
        if (isFinalLevel) {
          setPhase('complete');
          onDismiss();
        } else {
          setPhase('showing');
        }

        setIsFinalLevel(false);
      });
    }, 900);

    return () => clearTimeout(timer);
  }, [phase, isFinalLevel]);

  // Fade in the overlay when an answer is correct or incorrect.
  useEffect(() => {
    if (phase !== 'correct' && phase !== 'error') {
      overlayOpacity.setValue(0);
      return;
    }

    overlayOpacity.setValue(0);

    Animated.timing(overlayOpacity, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true
    }).start();

  }, [phase]);

  const handleColorPress = (color) => {
    if (phase !== 'input') return;

    const nextInput = [...userInput, color];
    setUserInput(nextInput);

    // Check whether the selected colour is correct.
    if (sequence[nextInput.length - 1] !== color) {
      setUserInput([]);
      setPhase('error');
      return;
    }

    // Check whether the entire sequence was completed.
    if (nextInput.length === sequence.length) {
      setUserInput([]);

      if (sequence.length >= 6) {
        setIsFinalLevel(true);
      } else {
        setIsFinalLevel(false);

        // Add one new colour for the next round.
        const nextSequence = [...sequence, getRandomColor()];
        setSequence(nextSequence);
      }

      setPhase('correct');
    }
  };

  const handleTryAgain = () => {
    const restarted = onTryAgain();

    if (!restarted) return;
    setAttempts(previous => previous + 1);

    // Reset the puzzle to four random colours.
    setSequence(
      Array.from({length: 4}, getRandomColor)
    );

    setUserInput([]);
    setActiveColor(null);
    setMessage('Watch the sequence carefully.');

    // Reset the countdown and introduction.
    setTimeRemaining(120 * 1000);
    setPhase('showing');
    setTimerKey(previous => previous + 1);
    setCountdownDuration(120 * 1000);
  };

  const minutes = Math.floor(timeRemaining / 60000);
  const seconds = Math.floor((timeRemaining % 60000) / 1000);

  const formattedTime =
    `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  return (
    <View style={styles.container}>
      {!['intro', 'ready', 'set', 'play'].includes(phase) && (
        <Text style={styles.timerLabel}>
          TIME REMAINING
        </Text>
      )}

      {!['intro', 'ready', 'set', 'play'].includes(phase) && (
        <Text style={[
          styles.timer,
          timeRemaining <= 10000 && styles.timerWarning
        ]}>
          {formattedTime}
        </Text>
      )}

      <Text style={styles.title}>
        MEMORY SEQUENCE
      </Text>

      {phase === 'expired' && (
        <View style={styles.expiredContainer}>
          <Text style={styles.expiredTitle}>
            TIME'S UP!
          </Text>

          <Text style={styles.expiredMessage}>
            You ran out of time. Try the puzzle again!
          </Text>

          <Pressable
            onPress={handleTryAgain}
            style={({pressed}) => [
                    styles.tryAgainButton,
                    {backgroundColor: pressed ? '#3c743e' : '#4CAF50'}
                ]}
          >
            <Text style={styles.tryAgainText}>
              TRY AGAIN
            </Text>
          </Pressable>
        </View>
      )}

      {phase === 'intro' && (
        <Text style={styles.countdown}>Tap the colours in the correct order.</Text>
      )}

      {phase === 'ready' && (
        <Text style={styles.countdown}>READY</Text>
      )}

      {phase === 'set' && (
        <Text style={styles.countdown}>SET</Text>
      )}

      {phase === 'play' && (
        <Text style={styles.countdown}>PLAY!</Text>
      )}

      {!['intro', 'ready', 'set', 'play', 'expired'].includes(phase) && (
        <Text style={styles.attemptCounter}>
          ATTEMPT {attempts}
        </Text>
      )}

      {!['intro', 'ready', 'set', 'play', 'expired'].includes(phase) && (
        <Text style={styles.progress}>
          LEVEL {sequence.length - 3}
        </Text>
      )}
      
      {!['intro', 'ready', 'set', 'play', 'expired'].includes(phase) && (
        <Text style={styles.message}>
          {message}
        </Text>
      )}
      
      {!['intro', 'ready', 'set', 'play', 'expired'].includes(phase) && (
        <View style={styles.buttonGrid}>
          {COLOR_NAMES.map((color) => {
            const isActive = activeColor === color;

            return (
              <Pressable
                key={color}
                onPress={() => handleColorPress(color)}
                disabled={phase !== 'input'}
                accessibilityLabel={`${color} button`}
                style={({pressed}) => [
                  styles.colorButton,
                  {
                    backgroundColor: pressed
                      ? COLORS[color] + '99'
                      : COLORS[color],

                    opacity:
                      phase === 'showing'
                        ? (isActive ? 1 : 0.4)
                        : phase === 'input'
                          ? 1
                          : 0.6,

                    transform: [
                      {scale: isActive ? 1.08 : pressed ? 0.95 : 1}
                    ],

                    borderColor: pressed ? '#FFFFFF' : 'transparent'
                  }
                ]}
              >
                <Text style={styles.buttonText}>
                  {color.toUpperCase()}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}

      <Text style={styles.inputProgress}>
        {phase === 'input'
          ? `${userInput.length} / ${sequence.length}`
          : ''}
      </Text>

      {phase === 'correct' && (
        <Animated.View
          style={[
            styles.correctOverlay,
            {opacity: overlayOpacity}
          ]}
        >
          <View style={styles.correctCard}>
            <Text style={styles.correctTitle}>CORRECT!</Text>
            <Text style={styles.correctMessage}>
              Level completed!
            </Text>
          </View>
        </Animated.View>
      )}

      {phase === 'error' && (
        <Animated.View
          style={[
            styles.errorOverlay,
            {opacity: overlayOpacity}
          ]}
        >
          <View style={styles.errorCard}>
            <Text style={styles.errorTitle}>INCORRECT!</Text>
            <Text style={styles.errorMessage}>
              Try again!
            </Text>
          </View>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 35
  },
  title: {
    color: '#FFFFFF',
    fontSize: 36,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  timerLabel: {
    color: '#888888',
    fontSize: 12,
    letterSpacing: 2
  },
  timer: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 10
  },
  timerWarning: {
    color: '#F44336'
  },
  countdown: {
    color: '#888888',
    fontSize: 30,
    textAlign: 'center'
  },
  progress: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20
  },
  message: {
    color: '#CCCCCC',
    fontSize: 16,
    textAlign: 'center',
    minHeight: 45
  },
  buttonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    maxWidth: 300
  },
  colorButton: {
    width: 125,
    height: 125,
    borderRadius: 22,
    borderWidth: 4,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    margin: 9
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    letterSpacing: 1
  },
  inputProgress: {
    color: '#888888',
    fontSize: 14,
    marginTop: 15
  },
  expiredContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    width: '100%'
  },
  expiredTitle: {
    color: '#F44336',
    fontSize: 36,
    fontWeight: 'bold',
    marginBottom: 15
  },
  expiredMessage: {
    color: '#CCCCCC',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 30
  },
  tryAgainButton: {
    paddingVertical: 18,
    paddingHorizontal: 45,
    borderRadius: 15
  },
  tryAgainText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    letterSpacing: 2
  },
  attemptCounter: {
    color: '#888888',
    fontSize: 14,
    fontWeight: 'bold',
    letterSpacing: 2,
    marginBottom: 10
  },
  correctOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100
  },
  correctCard: {
    backgroundColor: '#123d2b',
    borderWidth: 2,
    borderColor: '#4CAF50',
    borderRadius: 20,
    paddingVertical: 35,
    paddingHorizontal: 45,
    alignItems: 'center'
  },
  correctTitle: {
    color: '#4CAF50',
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 10
  },
  correctMessage: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold'
  },
  errorOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100
  },
  errorCard: {
    backgroundColor: '#3d1212',
    borderWidth: 2,
    borderColor: '#F44336',
    borderRadius: 20,
    paddingVertical: 35,
    paddingHorizontal: 35,
    alignItems: 'center'
  },
  errorTitle: {
    color: '#F44336',
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 10
  },
  errorMessage: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold'
  }
});