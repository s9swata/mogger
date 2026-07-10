import { useCallback, useEffect, useRef, useState } from "react";
import { Text, View, StyleSheet, Pressable } from "react-native";
import {
  Camera,
  useCameraDevice,
  useCameraPermission,
} from "react-native-vision-camera";
import { useFocusEffect, useRouter } from "expo-router";
import { colors } from "../theme/colors";
import { font, fonts, type } from "../theme/typography";
import { useFaceStore } from "../store/useFaceStore";
import { FloatingTabBar } from "../components/FloatingTabBar";

type CaptureState = "idle" | "ready" | "capturing" | "error";

export default function CaptureScreen() {
  const router = useRouter();
  const device = useCameraDevice("front");
  const { hasPermission, requestPermission } = useCameraPermission();
  const cameraRef = useRef<Camera>(null);
  const [captureState, setCaptureState] = useState<CaptureState>("idle");
  const [statusMessage, setStatusMessage] = useState("");
  const [isCameraReady, setIsCameraReady] = useState(false);

  const setLastImageUri = useFaceStore((s) => s.setLastImageUri);
  const setLastImageOrientation = useFaceStore((s) => s.setLastImageOrientation);
  const setLastMetrics = useFaceStore((s) => s.setLastMetrics);
  const setError = useFaceStore((s) => s.setError);
  const setScanning = useFaceStore((s) => s.setScanning);
  const outputOrientationMode = useFaceStore((s) => s.outputOrientationMode);
  const setOutputOrientationMode = useFaceStore(
    (s) => s.setOutputOrientationMode,
  );

  // Reset shutter / camera readiness every time this screen is shown.
  // Leaving after a capture used to leave captureState stuck on "capturing".
  useFocusEffect(
    useCallback(() => {
      setIsCameraReady(false);
      setStatusMessage("");
      if (hasPermission) {
        setCaptureState("ready");
      } else {
        setCaptureState("idle");
      }
      return () => {
        setCaptureState("idle");
        setIsCameraReady(false);
      };
    }, [hasPermission]),
  );

  useEffect(() => {
    if (!hasPermission) {
      requestPermission().then((granted) => {
        setCaptureState(granted ? "ready" : "error");
        if (!granted) setStatusMessage("Camera permission is required");
      });
    } else {
      setCaptureState((prev) => (prev === "capturing" ? prev : "ready"));
    }
  }, [hasPermission, requestPermission]);

  const handleCapture = useCallback(async () => {
    if (!cameraRef.current || captureState !== "ready" || !isCameraReady) {
      return;
    }

    setCaptureState("capturing");
    setError(null);
    setLastMetrics(null);

    try {
      const photo = await cameraRef.current.takePhoto({
        enableShutterSound: false,
        flash: "off",
      });

      const uri = photo.path.startsWith("file://")
        ? photo.path
        : `file://${photo.path}`;

      setLastImageUri(uri);
      setLastImageOrientation(photo.orientation ?? null);
      setScanning(true);
      router.push("/analyzing");
    } catch (err: unknown) {
      const message =
        err && typeof err === "object" && "message" in err
          ? String((err as { message?: string }).message)
          : "Capture failed. Try again.";
      const code =
        err && typeof err === "object" && "code" in err
          ? String((err as { code?: string }).code)
          : "";
      setCaptureState("error");
      setIsCameraReady(false);
      setStatusMessage(code ? `${message} (${code})` : message);
    }
  }, [
    captureState,
    isCameraReady,
    router,
    setError,
    setLastImageUri,
    setLastImageOrientation,
    setLastMetrics,
    setScanning,
  ]);

  if (!hasPermission || captureState === "idle") {
    return (
      <View style={styles.container}>
        <Text style={styles.message}>Requesting camera permission...</Text>
      </View>
    );
  }

  if (!device) {
    return (
      <View style={styles.container}>
        <Text style={styles.message}>No front camera available</Text>
      </View>
    );
  }

  if (captureState === "error") {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{statusMessage}</Text>
        <Pressable
          style={styles.retryButton}
          onPress={() => {
            setIsCameraReady(false);
            setCaptureState("ready");
          }}
        >
          <Text style={styles.retryText}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  const isActive = captureState === "ready" || captureState === "capturing";

  return (
    <View style={styles.container}>
      <Camera
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        device={device}
        isActive={isActive}
        photo={true}
        outputOrientation={outputOrientationMode}
        onInitialized={() => setIsCameraReady(true)}
        onError={(e) => {
          setCaptureState("error");
          setStatusMessage(e.message || "Camera error");
        }}
      />

      <View style={styles.topBar}>
        <Text style={styles.topTitle}>Scan</Text>
        <View style={styles.modeRow}>
          <Pressable
            style={[
              styles.modeChip,
              outputOrientationMode === "preview" && styles.modeChipActive,
            ]}
            onPress={() => setOutputOrientationMode("preview")}
            disabled={captureState === "capturing"}
          >
            <Text
              style={[
                styles.modeChipText,
                outputOrientationMode === "preview" && styles.modeChipTextActive,
              ]}
            >
              Portrait
            </Text>
          </Pressable>
          <Pressable
            style={[
              styles.modeChip,
              outputOrientationMode === "device" && styles.modeChipActive,
            ]}
            onPress={() => setOutputOrientationMode("device")}
            disabled={captureState === "capturing"}
          >
            <Text
              style={[
                styles.modeChipText,
                outputOrientationMode === "device" && styles.modeChipTextActive,
              ]}
            >
              Follow phone
            </Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.overlay}>
        <View style={styles.faceGuide}>
          <View style={styles.faceOval} />
        </View>
        <Text style={styles.hint}>
          {captureState === "capturing"
            ? "Capturing…"
            : "Center your face in the oval"}
        </Text>
      </View>

      <View style={styles.bottomBar}>
        <Pressable
          style={({ pressed }) => [
            styles.captureButton,
            pressed && { opacity: 0.7 },
            (captureState === "capturing" || !isCameraReady) && { opacity: 0.5 },
          ]}
          onPress={handleCapture}
          disabled={captureState !== "ready" || !isCameraReady}
        >
          <View style={styles.captureInner} />
        </Pressable>
      </View>

      <FloatingTabBar />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.systemBackground,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.systemBackground,
    gap: 16,
    padding: 24,
  },
  message: {
    ...font,
    flex: 1,
    textAlign: "center",
    textAlignVertical: "center",
    color: colors.secondaryLabel,
    fontSize: type.md,
  },
  errorText: {
    ...font,
    color: colors.systemRed,
    fontSize: type.md,
    textAlign: "center",
  },
  retryButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: colors.label,
    borderRadius: 12,
  },
  retryText: {
    ...font,
    color: colors.systemBackground,
    fontSize: type.md,
  },
  topBar: {
    position: "absolute",
    top: 56,
    left: 16,
    right: 16,
    zIndex: 2,
    gap: 12,
  },
  topTitle: {
    fontFamily: fonts.body,
    color: colors.label,
    fontSize: type.lg,
    textAlign: "center",
  },
  modeRow: {
    flexDirection: "row",
    alignSelf: "center",
    backgroundColor: "rgba(24,24,27,0.85)",
    borderRadius: 999,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 4,
  },
  modeChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  modeChipActive: {
    backgroundColor: colors.tertiarySystemBackground,
  },
  modeChipText: {
    ...font,
    color: colors.tertiaryLabel,
    fontSize: type.sm,
  },
  modeChipTextActive: {
    color: colors.label,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center",
  },
  faceGuide: {
    width: 260,
    height: 340,
    justifyContent: "center",
    alignItems: "center",
  },
  faceOval: {
    width: "100%",
    height: "100%",
    borderRadius: 130,
    borderWidth: 1.5,
    borderColor: "rgba(250, 250, 250, 0.45)",
    borderCurve: "continuous",
  },
  hint: {
    ...font,
    marginTop: 24,
    color: colors.secondaryLabel,
    fontSize: type.md,
  },
  bottomBar: {
    position: "absolute",
    bottom: 108,
    alignSelf: "center",
  },
  captureButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "rgba(250, 250, 250, 0.15)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: colors.label,
  },
  captureInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.label,
  },
});
