import React, { useState, useRef, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Alert, Image } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useNavigation, useRoute } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
// Kita pakai api instance ini biar rapi, ganti fetch manual
import api from '../services/api'; 

export default function CameraScreen() {
    const navigation = useNavigation();
    const route = useRoute();
    const cameraRef = useRef(null);
    const { latitude, longitude } = route.params || {};
    const [permission, requestPermission] = useCameraPermissions();
    const [photo, setPhoto] = useState(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!permission) requestPermission();
    }, [permission]);

    if (!permission || !permission.granted) {
        return (
            <View style={styles.container}>
                <Text style={{ textAlign: 'center', color: 'white' }}>Butuh izin kamera</Text>
                <TouchableOpacity onPress={requestPermission} style={styles.btnIzin}>
                    <Text style={styles.text}>Berikan Izin</Text>
                </TouchableOpacity>
            </View>
        );
    }

    const takePicture = async () => {
        if (cameraRef.current) {
            try {
                const photoData = await cameraRef.current.takePictureAsync({
                    quality: 0.5,
                    base64: false,
                    skipProcessing: true,
                });
                setPhoto(photoData.uri);
            } catch (e) {
                Alert.alert("Error", "Gagal jepret");
            }
        }
    };

    const uploadAbsensi = async () => {
        if (!photo) return;
        if (!latitude || !longitude) {
            Alert.alert("Error", "Lokasi hilang. Kembali ke Home.");
            return;
        }

        setLoading(true);

        try {
            const token = await AsyncStorage.getItem('auth_token');
            if (!token) throw new Error("Token tidak ditemukan. Login ulang.");

            const formData = new FormData();
            formData.append('image', {
                uri: photo,
                name: `absensi_${Date.now()}.jpg`,
                type: 'image/jpeg',
            });
            formData.append('latitude', String(latitude));
            formData.append('longitude', String(longitude));

            // MENGGUNAKAN AXIOS (api.js) TAPI HEADER MANUAL
            // Axios kadang otomatis set content-type yang salah untuk FormData di RN
            // Jadi kita set header Content-Type ke undefined biar browser/RN yang ngatur boundary-nya
            const response = await api.post('/attendance', formData, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'multipart/form-data', 
                },
                transformRequest: (data, headers) => {
                    return formData; // Paksa kirim FormData mentah
                }
            });

            console.log("RESPONSE:", response.data);
            
            Alert.alert("Sukses", "Absensi Berhasil!", [
                { text: "OK", onPress: () => navigation.replace("Home") }
            ]);

        } catch (error) {
            console.log("Upload Error:", error.response?.data || error.message);
            
            // Deteksi spesifik Unauthenticated
            if (error.response?.status === 401 || error.message.includes('Unauthenticated')) {
                Alert.alert("Sesi Habis", "Silakan login ulang", [
                    { text: "OK", onPress: () => navigation.replace("Login") }
                ]);
            } else {
                Alert.alert("Gagal", error.response?.data?.message || "Gagal upload");
            }
        } finally {
            setLoading(false);
        }
    };

    // ... (Bagian return View / JSX sama persis seperti sebelumnya)
    return (
        <View style={styles.container}>
             {!photo ? (
                <View style={styles.fullScreen}>
                    <CameraView style={styles.fullScreen} facing="front" ref={cameraRef} />
                    <View style={styles.overlayBottom}>
                        <TouchableOpacity style={styles.captureButton} onPress={takePicture}>
                            <View style={styles.innerCircle} />
                        </TouchableOpacity>
                    </View>
                </View>
            ) : (
                <View style={styles.previewContainer}>
                    <Image source={{ uri: photo }} style={styles.previewImage} />
                    <View style={styles.actionButtons}>
                        {loading ? (
                            <ActivityIndicator size="large" color="#2563EB" />
                        ) : (
                            <>
                                <TouchableOpacity style={styles.retakeBtn} onPress={() => setPhoto(null)}>
                                    <Text style={styles.retakeText}>Ulang</Text>
                                </TouchableOpacity>
                                <TouchableOpacity style={styles.uploadBtn} onPress={uploadAbsensi}>
                                    <Text style={styles.uploadText}>KIRIM</Text>
                                </TouchableOpacity>
                            </>
                        )}
                    </View>
                </View>
            )}
        </View>
    );
}

// ... (Styles sama persis)
const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: 'black' },
    fullScreen: { flex: 1, width: '100%', height: '100%' },
    overlayBottom: { position: 'absolute', bottom: 50, left: 0, right: 0, alignItems: 'center', justifyContent: 'center' },
    captureButton: { width: 80, height: 80, borderRadius: 40, backgroundColor: 'rgba(255,255,255,0.3)', justifyContent: 'center', alignItems: 'center', borderWidth: 4, borderColor: 'white' },
    innerCircle: { width: 60, height: 60, borderRadius: 30, backgroundColor: 'white' },
    previewContainer: { flex: 1, backgroundColor: 'black' },
    previewImage: { flex: 1, resizeMode: 'contain' },
    actionButtons: { position: 'absolute', bottom: 50, width: '100%', flexDirection: 'row', justifyContent: 'center', gap: 20 },
    retakeBtn: { padding: 15, backgroundColor: '#EF4444', borderRadius: 10 },
    retakeText: { color: 'white', fontWeight: 'bold' },
    uploadBtn: { padding: 15, backgroundColor: '#10B981', borderRadius: 10, width: 150, alignItems: 'center' },
    uploadText: { color: 'white', fontWeight: 'bold' },
    btnIzin: { marginTop: 20, padding: 10, backgroundColor: 'blue', borderRadius: 5 },
    text: { color: 'white' }
});