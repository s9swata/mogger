import { useEffect } from "react";
import { View, ActivityIndicator, StyleSheet } from "react-native";
import { Stack } from "expo-router/stack";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import { colors } from "../theme/colors";
import { fonts } from "../theme/typography";
import { useUserStore } from "../store/useUserStore";

export default function RootLayout() {
  const loadUsername = useUserStore((s) => s.loadUsername);
  const [fontsLoaded, fontError] = useFonts({
    [fonts.body]: require("../assets/fonts/SupercellMagic-Regular.ttf"),
  });

  useEffect(() => {
    void loadUsername();
  }, [loadUsername]);

  // Wait for fonts, but don't block forever if load fails (that can freeze
  // the UI on a blank/white native window background).
  if (!fontsLoaded && !fontError) {
    return (
      <View style={styles.boot}>
        <ActivityIndicator color={colors.label} />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: "fade",
          contentStyle: { backgroundColor: colors.systemBackground },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="capture" />
        <Stack.Screen
          name="analyzing"
          options={{
            gestureEnabled: false,
            animation: "fade",
          }}
        />
        <Stack.Screen
          name="results"
          options={{
            animation: "slide_from_bottom",
          }}
        />
        <Stack.Screen
          name="tips"
          options={{
            animation: "slide_from_right",
          }}
        />
        <Stack.Screen
          name="leaderboard"
          options={{
            animation: "slide_from_right",
          }}
        />
      </Stack>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.systemBackground,
  },
  boot: {
    flex: 1,
    backgroundColor: colors.systemBackground,
    alignItems: "center",
    justifyContent: "center",
  },
});
