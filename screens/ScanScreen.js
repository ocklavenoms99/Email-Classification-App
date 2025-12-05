import React, { useEffect, useRef, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Image, ActivityIndicator, ScrollView, Alert } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import { analyzeImageThreeStep } from "../utils/chatgpt";

const ScanScreen = () => {
    const [cameraPermission, requestCameraPermission] = useCameraPermissions();
    const [libraryStatus, requestLibraryPermission] = ImagePicker.useMediaLibraryPermissions();
	const cameraRef = useRef(null);
	const [capturedUri, setCapturedUri] = useState(null);
	const [loading, setLoading] = useState(false);
	const [result, setResult] = useState(null);
    const [cameraReady, setCameraReady] = useState(false);

    useEffect(() => {
        if (cameraPermission && cameraPermission.status == null) return;
        if (!cameraPermission?.granted) {
            requestCameraPermission();
        }
        if (!libraryStatus?.granted) {
            requestLibraryPermission();
        }
    }, [cameraPermission, libraryStatus]);

    // Fallback: mark camera ready a short time after mount when permission is granted
    useEffect(() => {
        if (capturedUri) return; // not showing camera
        if (cameraPermission?.granted) {
            const t = setTimeout(() => setCameraReady(true), 1200);
            return () => clearTimeout(t);
        } else {
            setCameraReady(false);
        }
    }, [cameraPermission?.granted, capturedUri]);

	const takePicture = async () => {
		try {
			if (!cameraRef.current) return;
			const photo = await cameraRef.current.takePictureAsync({ quality: 0.7, base64: false });
			setCapturedUri(photo?.uri || null);
			setResult(null);
		} catch (e) {
			Alert.alert("Error", "Failed to take picture");
		}
	};

	const pickImage = async () => {
		try {
			const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.8 });
			if (!res.canceled && res.assets && res.assets[0]?.uri) {
				setCapturedUri(res.assets[0].uri);
				setResult(null);
			}
		} catch (e) {
			Alert.alert("Error", "Failed to pick image");
		}
	};

	const analyze = async () => {
		if (!capturedUri) return;
        try {
			setLoading(true);
            const res = await analyzeImageThreeStep(capturedUri);
			setResult(res);
		} catch (e) {
			Alert.alert("Analysis failed", e.message || "Could not analyze image");
		} finally {
			setLoading(false);
		}
	};

	return (
		<View style={styles.container}>
            <View style={styles.cameraContainer}>
                {capturedUri ? (
                    <View style={{ flex: 1 }}>
                        <Image source={{ uri: capturedUri }} style={styles.preview} />
                        <TouchableOpacity
                            style={styles.closeBtn}
                            onPress={() => { setCapturedUri(null); setResult(null); setCameraReady(false); }}
                            activeOpacity={0.7}
                        >
                            <Ionicons name="close" size={18} color="#fff" />
                        </TouchableOpacity>
                    </View>
                ) : cameraPermission?.granted ? (
                    <>
                        <CameraView
                            ref={cameraRef}
                            style={styles.camera}
                            facing="back"
                            onCameraReady={() => setCameraReady(true)}
                            onMountError={() => {
                                setCameraReady(false);
                                Alert.alert("Camera error", "Failed to initialize camera.");
                            }}
                        />
                        {!cameraReady && (
                            <View style={styles.cameraOverlay}> 
                                <ActivityIndicator color="#fff" />
                                <Text style={styles.cameraOverlayText}>Initializing camera…</Text>
                            </View>
                        )}
                    </>
                ) : (
                    <View style={styles.permissionBox}>
                        <Text style={styles.permissionText}>Camera permission is required.</Text>
                        <TouchableOpacity style={styles.permissionBtn} onPress={requestCameraPermission}>
                            <Text style={styles.permissionBtnText}>Grant Permission</Text>
                        </TouchableOpacity>
                    </View>
                )}
            </View>

			<View style={styles.actions}>
				<TouchableOpacity style={styles.actionBtn} onPress={takePicture}>
					<Ionicons name="camera" size={22} color="#fff" />
					<Text style={styles.actionText}>Capture</Text>
				</TouchableOpacity>
				<TouchableOpacity style={styles.actionBtn} onPress={pickImage}>
					<Ionicons name="image" size={22} color="#fff" />
					<Text style={styles.actionText}>Upload</Text>
				</TouchableOpacity>
				<TouchableOpacity style={[styles.actionBtn, !capturedUri && { opacity: 0.5 }]} onPress={analyze} disabled={!capturedUri || loading}>
					{loading ? (
						<ActivityIndicator color="#fff" />
					) : (
						<>
							<Ionicons name="search" size={22} color="#fff" />
							<Text style={styles.actionText}>Analyze</Text>
						</>
					)}
				</TouchableOpacity>
			</View>

			<ScrollView style={styles.resultBox}>
				{result ? (
					<View>
						<Text style={styles.resultTitle}>Result</Text>
						<Text style={styles.resultLine}>Contains Email: {result.containsEmail ? "Yes" : "No"}</Text>
						{result.containsEmail && (
							<Text style={[styles.badge, result.classification === "FRAUD" ? styles.badgeFraud : styles.badgeSafe]}>
								{result.classification === "FRAUD" ? "Fraud" : "Safe"}
							</Text>
						)}
						{result.reason ? <Text style={styles.reason}>{result.reason}</Text> : null}
						{typeof result.probability === "number" ? (
							<Text style={styles.prob}>Confidence: {result.probability}%</Text>
						) : null}
						{result.text ? <Text style={styles.extracted}>{result.text}</Text> : null}
					</View>
				) : (
					<Text style={styles.hint}>Capture or upload an image to analyze.</Text>
				)}
			</ScrollView>
		</View>
	);
};

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: "#fff",
	},
	cameraContainer: {
		height: 360,
		backgroundColor: "#000",
	},
	camera: {
		flex: 1,
	},
	cameraOverlay: {
		position: "absolute",
		top: 0,
		left: 0,
		right: 0,
		bottom: 0,
		backgroundColor: "rgba(0,0,0,0.35)",
		alignItems: "center",
		justifyContent: "center",
	},
	cameraOverlayText: {
		marginTop: 8,
		color: "#fff",
	},
	permissionBox: {
		flex: 1,
		alignItems: "center",
		justifyContent: "center",
		backgroundColor: "#111",
	},
	permissionText: {
		color: "#fff",
		marginBottom: 10,
	},
	permissionBtn: {
		backgroundColor: "#6C63FF",
		paddingHorizontal: 14,
		paddingVertical: 8,
		borderRadius: 18,
	},
	permissionBtnText: {
		color: "#fff",
		fontWeight: "600",
	},
	preview: {
		width: "100%",
		height: "100%",
		resizeMode: "cover",
	},
	closeBtn: {
		position: "absolute",
		top: 12,
		right: 12,
		width: 28,
		height: 28,
		borderRadius: 14,
		backgroundColor: "rgba(0,0,0,0.6)",
		alignItems: "center",
		justifyContent: "center",
		borderWidth: 1,
		borderColor: "rgba(255,255,255,0.6)",
	},
	actions: {
		flexDirection: "row",
		justifyContent: "space-around",
		paddingVertical: 12,
		backgroundColor: "#f8f8ff",
		borderTopWidth: 1,
		borderTopColor: "#eee",
	},
	actionBtn: {
		flexDirection: "row",
		alignItems: "center",
		gap: 6,
		backgroundColor: "#6C63FF",
		paddingHorizontal: 14,
		paddingVertical: 8,
		borderRadius: 18,
	},
	actionText: {
		color: "#fff",
		marginLeft: 6,
		fontWeight: "600",
	},
	resultBox: {
		flex: 1,
		padding: 16,
	},
	resultTitle: {
		fontSize: 16,
		fontWeight: "700",
		marginBottom: 6,
		color: "#000",
	},
	resultLine: {
		fontSize: 14,
		color: "#000",
		marginBottom: 8,
	},
	badge: {
		alignSelf: "flex-start",
		paddingHorizontal: 10,
		paddingVertical: 4,
		borderRadius: 12,
		marginBottom: 6,
		color: "#fff",
		fontSize: 12,
		fontWeight: "700",
		overflow: "hidden",
		textTransform: "uppercase",
	},
	badgeFraud: {
		backgroundColor: "#E65A5A",
	},
	badgeSafe: {
		backgroundColor: "#38FF3F",
		color: "#0a1f0a",
	},
	reason: {
		fontSize: 13,
		color: "#555",
		marginTop: 4,
	},
	prob: {
		fontSize: 12,
		color: "#6C63FF",
		marginTop: 2,
		fontWeight: "600",
	},
	extracted: {
		fontSize: 12,
		color: "#333",
		marginTop: 10,
		borderTopWidth: 1,
		borderTopColor: "#eee",
		paddingTop: 8,
	},
});

export default ScanScreen;


