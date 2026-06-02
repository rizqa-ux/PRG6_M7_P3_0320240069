import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';

export default function AboutScreen() {
    // 1. Kumpulan State
    const [permission, requestPermission] = useCameraPermissions();
    const [isCameraOpen, setIsCameraOpen] = useState(false);
    const [mahasiswa, setMahasiswa] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    const cameraRef = useRef(null);

    const NIM_USER = "0320240069"; // Ganti dengan NIM kamu
    const BASE_URL = "http://10.1.12.213:8080/api/mahasiswa"; // Ganti IP kamu

    // 2. Load data saat pertama kali buka halaman
    useEffect(() => {
        fetchMahasiswa();
    }, []);

    // 3. Fungsi ambil foto dari kamera
    const takePicture = async () => {
        if (cameraRef.current) {
            try {
                const photo = await cameraRef.current.takePictureAsync({ quality: 0.3 });
                await uploadPhoto(photo.uri);
            } catch (error) {
                Alert.alert("Error", "Gagal mengambil foto.");
                console.error("takePicture error:", error);
            }
        }
    };

    // 4. GET data mahasiswa dari API
    const fetchMahasiswa = async () => {
        setIsLoading(true);
        try {
            const response = await fetch(`${BASE_URL}/${NIM_USER}`);
            if (response.ok) {
                const data = await response.json();
                setMahasiswa(data);
            } else if (response.status === 404) {
                // Jawaban Tugas No.2: Handle NIM tidak ditemukan
                Alert.alert(
                    "Data Tidak Ditemukan",
                    `Mahasiswa dengan NIM ${NIM_USER} belum terdaftar di server. Silakan upload foto terlebih dahulu.`
                );
                setMahasiswa(null);
            } else {
                Alert.alert("Error", `Gagal mengambil data. Status: ${response.status}`);
            }
        } catch (error) {
            Alert.alert("Koneksi Gagal", "Tidak dapat terhubung ke server. Pastikan server menyala dan IP sudah benar.");
            console.error("fetchMahasiswa error:", error);
        } finally {
            setIsLoading(false);
        }
    };
    

    // 5. Upload foto ke API menggunakan Multipart Form Data
    const uploadPhoto = async (uri) => {
    setIsLoading(true);

    try {
        // Ambil file dari URI, konversi ke Blob dulu
        const fileResponse = await fetch(uri);
        const blob = await fileResponse.blob();

        const formData = new FormData();
        formData.append('nim', NIM_USER);
        formData.append('nama', "Rizqa Fakhirah"); // Ganti nama kamu
        formData.append('foto', blob, 'selfie.jpg'); // Pakai blob, bukan objek URI

        const response = await fetch(`${BASE_URL}/upload`, {
            method: 'POST',
            body: formData,
            // Tetap jangan set Content-Type manual
        });

        if (response.ok) {
            Alert.alert("Sukses", "Foto profil tersinkronisasi ke Server!");
            await fetchMahasiswa();
        } else {
            const errorText = await response.text();
            Alert.alert("Upload Gagal", `Detail: ${errorText}`);
            console.error("Upload error response:", errorText);
        }
    } catch (error) {
        Alert.alert("Error", "Gagal mengunggah foto ke server.");
        console.error("uploadPhoto error:", error);
    } finally {
        setIsLoading(false);
        setIsCameraOpen(false);
    }
};

    // 6. Tampilkan loading spinner
    if (isLoading) {
        return (
            <View style={styles.container}>
                <ActivityIndicator size="large" color="#0056b3" />
                <Text style={styles.loadingText}>Memuat data...</Text>
            </View>
        );
    }

    // 7. Tampilkan UI Kamera
    if (isCameraOpen) {
        if (!permission) {
            return (
                <View style={styles.container}>
                    <Text>Memuat perizinan kamera...</Text>
                </View>
            );
        }

        if (!permission.granted) {
            return (
                <View style={styles.container}>
                    <Text style={styles.infoText}>Kami butuh akses kamera untuk Selfie Profil.</Text>
                    <TouchableOpacity style={styles.button} onPress={requestPermission}>
                        <Text style={styles.buttonText}>Beri Izin Kamera</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.buttonDanger} onPress={() => setIsCameraOpen(false)}>
                        <Text style={styles.buttonText}>Batal</Text>
                    </TouchableOpacity>
                </View>
            );
        }

        return (
            <View style={styles.container}>
                <CameraView
                    style={StyleSheet.absoluteFillObject}
                    facing="front"
                    ref={cameraRef}
                >
                    <View style={styles.cameraOverlay}>
                        <TouchableOpacity style={styles.captureButton} onPress={takePicture}>
                            <Text style={styles.captureButtonText}>📸 Ambil & Kirim</Text>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => setIsCameraOpen(false)}>
                            <Text style={styles.cancelText}>Batal</Text>
                        </TouchableOpacity>
                    </View>
                </CameraView>
            </View>
        );
    }

    // 8. Tampilkan halaman profil (About)
    return (
        <View style={styles.container}>
            <View style={styles.profileCard}>

                {/* Konversi byte[] (BLOB) dari API menjadi Base64 untuk ditampilkan di Image */}
                <Image
                    source={
                        mahasiswa?.fotoMhs
                            ? { uri: `data:image/jpeg;base64,${mahasiswa.fotoMhs}` }
                            : { uri: 'https://i.pravatar.cc/150?img=3' } // Fallback jika foto kosong
                    }
                    style={styles.profileImage}
                />

                <Text style={styles.nameText}>{mahasiswa?.namaMhs || "Mahasiswa"}</Text>
                <Text style={styles.nimText}>{NIM_USER}</Text>

                <TouchableOpacity style={styles.button} onPress={() => setIsCameraOpen(true)}>
                    <Text style={styles.buttonText}>Ganti Foto Selfie</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.buttonRefresh} onPress={fetchMahasiswa}>
                    <Text style={styles.buttonText}>🔄 Refresh Data</Text>
                </TouchableOpacity>

            </View>
        </View>
    );
}

// 9. Styling
const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f4f6f9',
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        marginTop: 10,
        color: '#555',
        fontSize: 14,
    },
    profileCard: {
        backgroundColor: 'white',
        width: '85%',
        padding: 30,
        borderRadius: 20,
        alignItems: 'center',
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    profileImage: {
        width: 150,
        height: 150,
        borderRadius: 75,
        marginBottom: 20,
        borderWidth: 2,
        borderColor: '#0056b3',
        backgroundColor: '#e0e0e0',
    },
    nameText: {
        fontSize: 20,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    nimText: {
        fontSize: 16,
        color: 'gray',
        marginBottom: 20,
    },
    button: {
        backgroundColor: '#0056b3',
        padding: 12,
        borderRadius: 10,
        width: '100%',
        alignItems: 'center',
        marginBottom: 10,
    },
    buttonRefresh: {
        backgroundColor: '#28a745',
        padding: 12,
        borderRadius: 10,
        width: '100%',
        alignItems: 'center',
    },
    buttonDanger: {
        backgroundColor: '#dc3545',
        padding: 12,
        borderRadius: 10,
        width: '100%',
        alignItems: 'center',
        marginTop: 10,
    },
    buttonText: {
        color: 'white',
        fontWeight: 'bold',
    },
    cameraOverlay: {
        flex: 1,
        justifyContent: 'flex-end',
        alignItems: 'center',
    },
    captureButton: {
        backgroundColor: 'white',
        padding: 15,
        borderRadius: 30,
        marginBottom: 20,
        paddingHorizontal: 30,
    },
    captureButtonText: {
        fontWeight: 'bold',
        fontSize: 16,
    },
    cancelText: {
        color: 'white',
        marginBottom: 30,
        fontSize: 16,
    },
    infoText: {
        textAlign: 'center',
        marginBottom: 20,
        paddingHorizontal: 20,
        fontSize: 15,
    },
});