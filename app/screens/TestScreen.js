import React, {useState} from 'react';
import {
    Image,
    StyleSheet,
    View,
    Pressable,
    Text,
    FlatList
} from 'react-native';

import Clock from './Clock';
import Alarm from './Alarm';

// Screen that allows users to see the clock and set alarms
function TestScreen({
    onNavigate,
    is24Hour,
    setIs24Hour,
    alarms,
    onNewAlarm,
    onDeleteAlarm
    // setAlarms
    }) {

    // Navigation and alarm management states
    const [showAlarm, setShowAlarm] = useState(false);

    const handleClose = () => {
        onNavigate('Home')
    };

    const handle24Hour = () => {
        setIs24Hour(!is24Hour)
    };

    const handleAddAlarm = () => {
        setShowAlarm(true)
    };

    // Screen rendering
    return (
        <View style={styles.container}>
            <Clock use24Hour={is24Hour}/>
            <Pressable
                onPress={handleAddAlarm}
                style={({pressed}) => [
                    styles.alarmIcon,
                    {backgroundColor: pressed ? '#acacac' : '#ffffff'}
                ]}
            >
                <Text style={styles.alarmText}>Add Alarm</Text>
            </Pressable>
            <Pressable
                onPress={handleClose}
                style={({pressed}) => [
                    styles.closeIcon,
                    {backgroundColor: pressed ? '#3c9b95' : '#4ecdc4'}
                ]}
            >
                <Text style={styles.closeText}>Back</Text>
            </Pressable>
            <Pressable
                onPress={handle24Hour}
                style={({pressed}) => [
                    styles.settingsIcon,
                    {backgroundColor: pressed ? '#a2383d' : '#fc5c65'}
                ]}
            >
                <Text style={styles.settingsText}>24-Hour</Text>
            </Pressable>

            {showAlarm && <Alarm setShowAlarm={setShowAlarm} onNewAlarm={onNewAlarm}/>}

            <View style={styles.alarmsListContainer}>
                <Text style={styles.listTitle}>
                    Saved Alarms ({alarms.length}):
                </Text>
                {alarms.length === 0 ? (
                    <Text style={styles.noAlarmsText}>No alarms set yet</Text>
                ) : (
                    <FlatList
                        data={alarms}
                        keyExtractor={(item) => item.id}
                        renderItem={({item, index}) => (
                            <View style={styles.alarmRow}>
                                <View style={{flex: 1}}>
                                    <Text style={{color: '#4ecdc4', fontSize: 16, fontWeight: 'bold'}}>
                                        {item.name || 'Alarm'}
                                    </Text>
                                    <Text style={styles.alarmRowText}>{item.time}</Text>
                                    <Text style={{color: '#ccc', fontSize: 12}}>
                                        {item.type === 'once'
                                            ? `Once — ${new Date(item.date).toLocaleDateString()}`
                                            : item.days?.length === 7
                                                ? 'Every day'
                                                : [...item.days]
                                                    .sort((a, b) => a - b)
                                                    .map(day => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][day])
                                                    .join(', ')
                                        }
                                    </Text>
                                </View>
                                <Pressable
                                    onPress={() => onDeleteAlarm(item.id)}
                                    style={({pressed}) => [
                                        styles.deleteButton,
                                        {backgroundColor: pressed ? '#bd3a42' : '#fc5c65'}
                                    ]}
                                >
                                    <Text style={styles.deleteButtonText}>X</Text>
                                </Pressable>
                            </View>
                        )}
                    />
                )}
            </View>
        </View>
    );
}

// Preset graphical styles for components
const styles = StyleSheet.create({
    container: {
        backgroundColor: '#000000',
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    alarmsListContainer: {
        flex: 1,
        width: '80%',
        marginTop: 25,
        alignItems: 'center',
        backgroundColor: '#000000'
    },
    listTitle: {
        color: '#fff',
        fontSize: 22,
        fontWeight: 'bold',
        marginBottom: 10
    },
    noAlarmsText: {
        color: '#cacaca',
        fontSize: 16
    },
    alarmRow: {
        backgroundColor: '#444444',
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 10,
        marginVertical: 5,
        width: 225,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between'
    },
    alarmRowText: {
        color: '#fff',
        fontSize: 20,
        fontWeight: 'bold'
    },
    deleteButton: {
        width: 30,
        height: 30,
        borderRadius: 15,
        justifyContent: 'center',
        alignItems: 'center'
    },
    deleteButtonText:{
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 18
    },
    alarmIcon: {
        width: 120,
        height: 40,
        marginTop: 25,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 10,
    },
    alarmText: {
        color: '#000000',
        fontWeight: 'bold',
        fontSize: 20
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
    settingsIcon: {
        width: 100,
        height: 40,
        position: 'absolute',
        top: 20,
        right: 20,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 10
    },
    settingsText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 20
    }
})

export default TestScreen;