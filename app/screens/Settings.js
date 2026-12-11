
import React from 'react';
import {
    StyleSheet,
    Text,
    View,
    Pressable,
    Switch
} from 'react-native';

import Slider from '@react-native-community/slider';

function Settings({
    onNavigate,
    is24Hour,
    setIs24Hour,
    alarmVolume,
    setAlarmVolume
}) {

    const handleClose = () => {
        onNavigate('Home');
    };

    return (
        <View style={styles.background}>
            <View style={styles.settingRow}>
                <Text style={styles.settingText}>24-Hour Time</Text>

                <Switch
                    value={is24Hour}
                    onValueChange={setIs24Hour}
                    trackColor={{
                        false: '#777777',
                        true: '#4ecdc4'
                    }}
                    thumbColor="#ffffff"
                    style={{
                        transform: [{scaleX: 1.25}, {scaleY: 1.25}]
                    }}
                />
            </View>

            <View style={styles.volumeContainer}>
                <View style={styles.volumeHeader}>
                    <Text style={styles.settingText}>Alarm Volume</Text>

                    <Text style={styles.volumePercentage}>
                        {Math.round(alarmVolume * 100)}%
                    </Text>
                </View>

                <Slider
                    style={styles.slider}
                    minimumValue={0}
                    maximumValue={1}
                    step={0.01}
                    value={alarmVolume}
                    onValueChange={setAlarmVolume}
                    minimumTrackTintColor="#4ecdc4"
                    maximumTrackTintColor="#777777"
                    thumbTintColor="#ffffff"
                />
            </View>

            <Pressable
                onPress={handleClose}
                style={({pressed}) => [
                    styles.closeIcon,
                    {
                        backgroundColor: pressed
                            ? '#3c9b95'
                            : '#4ecdc4'
                    }
                ]}
            >
                <Text style={styles.closeText}>Back</Text>
            </Pressable>
        </View>
    );
}

const styles = StyleSheet.create({
    background: {
        backgroundColor: '#000000',
        flex: 1,
        justifyContent: 'flex-start',
        alignItems: 'center',
    },
    closeIcon: {
        width: 80,
        height: 40,
        position: 'absolute',
        top: 20,
        left: 20,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 10
    },
    closeText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 20
    },
    settingRow: {
        width: '80%',
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 15,
        backgroundColor: '#333333',
        borderRadius: 10,
        top: 100
    },
    settingText: {
        color: '#ffffff',
        fontSize: 20,
        fontWeight: 'bold'
    },
    volumeContainer: {
        width: '80%',
        padding: 15,
        backgroundColor: '#333333',
        borderRadius: 10,
        marginTop: 125
    },
    volumeHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center'
    },
    volumePercentage: {
        color: '#4ecdc4',
        fontSize: 20,
        fontWeight: 'bold'
    },
    slider: {
        width: '75%',
        height: 40,
        marginTop: 10,
        marginLeft: 30,
        transform: [{scaleX: 1.5}, {scaleY: 1.5}]
    },
});

export default Settings;