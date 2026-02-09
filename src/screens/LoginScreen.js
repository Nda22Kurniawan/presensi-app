import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Application from 'expo-application';
import api from '../services/api';

const LoginScreen = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    // Validasi input kosong
    if (!email || !password) {
      Alert.alert("Error", "Email dan Password wajib diisi");
      return;
    }

    setLoading(true);

    try {
      const deviceId = Application.androidId || "expo-device-id-emulator";

      console.log("Mencoba Login dengan:", email);

      // Kirim Request ke Laravel
      const response = await api.post('/login', {
        email: email,
        password: password,
        device_id: deviceId,
      });

      // Pastikan Token Ada
      if (response.data.success && response.data.token) {

        // SIMPAN TOKEN
        await AsyncStorage.setItem('auth_token', response.data.token);

        // SIMPAN DATA USER
        await AsyncStorage.setItem('user_data', JSON.stringify(response.data.user));

        // CEK APAKAH TERSIMPAN?
        const cekToken = await AsyncStorage.getItem('auth_token');
        console.log("TOKEN TERSIMPAN DI HP:", cekToken);

        if (cekToken) {
          // --- BAGIAN YANG DIUBAH ---
          // Hapus Alert, langsung pindah halaman
          navigation.replace('Home');
          // --------------------------
        } else {
          Alert.alert("Error", "Gagal menyimpan sesi login.");
        }

      } else {
        Alert.alert("Gagal", response.data.message || "Respon server tidak valid");
      }

    } catch (error) {
      console.log("LOGIN ERROR:", error.response?.data || error.message);
      const msg = error.response?.data?.message || 'Gagal terhubung ke server';
      Alert.alert('Login Gagal', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>E-Presensi</Text>
      <Text style={styles.subtitle}>Silakan masuk untuk absen</Text>

      <TextInput
        style={styles.input}
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
      />

      <TextInput
        style={styles.input}
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />

      <TouchableOpacity style={styles.button} onPress={handleLogin} disabled={loading}>
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>LOGIN</Text>
        )}
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 25, backgroundColor: '#fff' },
  title: { fontSize: 32, fontWeight: 'bold', textAlign: 'center', marginBottom: 10, color: '#2563EB' },
  subtitle: { fontSize: 16, textAlign: 'center', marginBottom: 30, color: '#666' },
  input: { borderWidth: 1, borderColor: '#ddd', padding: 15, borderRadius: 10, marginBottom: 15, backgroundColor: '#F9FAFB' },
  button: { backgroundColor: '#2563EB', padding: 15, borderRadius: 10, alignItems: 'center', marginTop: 10 },
  buttonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 }
});

export default LoginScreen;