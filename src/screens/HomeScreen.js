import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Alert, Dimensions } from 'react-native';
import MapView, { Marker, Circle } from 'react-native-maps';
import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';

const HomeScreen = () => {
  const navigation = useNavigation();
  const [user, setUser] = useState(null);
  const [location, setLocation] = useState(null);
  const [distance, setDistance] = useState(0);
  const [loading, setLoading] = useState(true);
  const [inRadius, setInRadius] = useState(false);

  // 1. Ambil Data User & Lokasi Saat Ini
  useEffect(() => {
    const initData = async () => {
      try {
        // Ambil data user dari Login
        const userData = await AsyncStorage.getItem('user_data');
        const parsedUser = JSON.parse(userData);
        setUser(parsedUser);

        // Minta Izin Lokasi
        let { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Izin Ditolak', 'Aplikasi butuh lokasi untuk presensi.');
          return;
        }

        // Ambil Koordinat HP
        let loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
        setLocation(loc.coords);

        // Hitung Jarak jika user punya kantor
        if (parsedUser.office) {
          const dist = calculateDistance(
            loc.coords.latitude,
            loc.coords.longitude,
            parseFloat(parsedUser.office.latitude),
            parseFloat(parsedUser.office.longitude)
          );
          setDistance(dist);
          setInRadius(dist <= parsedUser.office.radius);
        }

      } catch (error) {
        Alert.alert('Error', 'Gagal memuat data.');
      } finally {
        setLoading(false);
      }
    };

    initData();
  }, []);

  // Rumus Haversine (Menghitung Jarak Meter)
  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371e3; // Jari-jari bumi dalam meter
    const φ1 = (lat1 * Math.PI) / 180;
    const φ2 = (lat2 * Math.PI) / 180;
    const Δφ = ((lat2 - lat1) * Math.PI) / 180;
    const Δλ = ((lon2 - lon1) * Math.PI) / 180;

    const a =
      Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
      Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c; // Hasil dalam meter
  };

  const handleRefresh = () => {
    setLoading(true);
    // Reload logic (bisa dipanggil ulang function di useEffect)
    // Untuk demo, kita reload simpel:
    navigation.replace('Home');
  };

  if (loading || !location || !user) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2563EB" />
        <Text>Memuat Lokasi...</Text>
      </View>
    );
  }

  // Jika user belum disetting kantornya oleh Admin
  if (!user.office) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>Anda belum ditempatkan di kantor manapun.</Text>
        <Text>Hubungi Admin.</Text>
        <TouchableOpacity onPress={() => navigation.replace('Login')} style={{ marginTop: 20 }}>
          <Text style={{ color: 'blue' }}>Logout</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* PETA */}
      <MapView
        style={styles.map}
        initialRegion={{
          latitude: location.latitude,
          longitude: location.longitude,
          latitudeDelta: 0.005,
          longitudeDelta: 0.005,
        }}
        showsUserLocation={true}
      >
        {/* Marker Kantor */}
        <Marker
          coordinate={{
            latitude: parseFloat(user.office.latitude),
            longitude: parseFloat(user.office.longitude),
          }}
          title={user.office.name}
          description="Lokasi Absen"
        />

        {/* Lingkaran Radius */}
        <Circle
          center={{
            latitude: parseFloat(user.office.latitude),
            longitude: parseFloat(user.office.longitude),
          }}
          radius={user.office.radius}
          strokeColor="rgba(37, 99, 235, 0.5)"
          fillColor="rgba(37, 99, 235, 0.2)"
        />
      </MapView>

      {/* PANEL BAWAH */}
      <View style={styles.footer}>
        <Text style={styles.greeting}>Halo, {user.name}</Text>
        <Text style={styles.officeName}>{user.office.name}</Text>

        <View style={styles.infoRow}>
          <Text style={styles.label}>Jarak ke kantor:</Text>
          <Text style={[styles.value, inRadius ? styles.success : styles.danger]}>
            {distance.toFixed(0)} Meter
          </Text>
        </View>
        <Text style={styles.radiusInfo}>(Maksimal {user.office.radius} Meter)</Text>

        {/* TOMBOL ABSEN */}
        <TouchableOpacity
          style={[styles.button, !inRadius && styles.buttonDisabled]}
          disabled={!inRadius}
          onPress={() => {
            navigation.navigate('Camera', {
              latitude: location.latitude,
              longitude: location.longitude
            });
          }}
        >
          <Text style={styles.buttonText}>
            {inRadius ? "AMBIL FOTO PRESENSI" : "ANDA DI LUAR JANGKAUAN"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={handleRefresh} style={styles.refreshBtn}>
          <Text style={styles.refreshText}>Refresh Lokasi</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => navigation.replace('Login')} style={{ marginTop: 20 }}>
          <Text style={{ color: 'blue' }}>Logout</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  map: { width: Dimensions.get('window').width, height: '60%' },
  footer: {
    flex: 1,
    backgroundColor: 'white',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    padding: 20,
    marginTop: -30,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  greeting: { fontSize: 18, color: '#666' },
  officeName: { fontSize: 24, fontWeight: 'bold', marginBottom: 15, color: '#333' },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 },
  label: { fontSize: 16 },
  value: { fontSize: 18, fontWeight: 'bold' },
  success: { color: 'green' },
  danger: { color: 'red' },
  radiusInfo: { fontSize: 12, color: '#999', marginBottom: 20, textAlign: 'right' },
  button: {
    backgroundColor: '#2563EB',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
  },
  buttonDisabled: {
    backgroundColor: '#9CA3AF',
  },
  buttonText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
  errorText: { color: 'red', marginBottom: 10, fontWeight: 'bold' },
  refreshBtn: { marginTop: 15, alignItems: 'center' },
  refreshText: { color: '#2563EB' }
});

export default HomeScreen;