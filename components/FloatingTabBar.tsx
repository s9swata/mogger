import { Text, View, Pressable, StyleSheet } from "react-native";
import { usePathname, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "../theme/colors";
import { font, type } from "../theme/typography";
import { useFaceStore } from "../store/useFaceStore";

/** Space to reserve at the bottom of scroll content so the pill doesn’t cover UI */
export const FLOATING_TAB_INSET = 88;

type TabId = "cam" | "leaderboard";

export function FloatingTabBar() {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const clearSession = useFaceStore((s) => s.clearSession);

  const active: TabId =
    pathname.includes("leaderboard") ? "leaderboard" : "cam";

  const goCam = () => {
    if (pathname === "/capture" || pathname.endsWith("/capture")) return;
    // Fresh scan when leaving results/tips
    if (
      pathname.includes("results") ||
      pathname.includes("tips") ||
      pathname.includes("analyzing")
    ) {
      clearSession();
    }
    router.replace("/capture");
  };

  const goLeaderboard = () => {
    if (pathname.includes("leaderboard")) return;
    router.push("/leaderboard");
  };

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 12) }]}
    >
      <View style={styles.pill}>
        <Pressable
          style={[styles.tab, active === "cam" && styles.tabActive]}
          onPress={goCam}
          hitSlop={6}
        >
          <Text
            style={[styles.tabText, active === "cam" && styles.tabTextActive]}
            numberOfLines={1}
          >
            Cam
          </Text>
        </Pressable>
        <Pressable
          style={[styles.tab, active === "leaderboard" && styles.tabActive]}
          onPress={goLeaderboard}
          hitSlop={6}
        >
          <Text
            style={[
              styles.tabText,
              active === "leaderboard" && styles.tabTextActive,
            ]}
            numberOfLines={1}
          >
            Leaderboard
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    zIndex: 50,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(24, 24, 27, 0.92)",
    borderRadius: 999,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 2,
    // soft float
    shadowColor: "#000",
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  tab: {
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 999,
    minWidth: 88,
    alignItems: "center",
  },
  tabActive: {
    backgroundColor: colors.label,
  },
  tabText: {
    ...font,
    fontSize: type.sm,
    color: colors.tertiaryLabel,
  },
  tabTextActive: {
    color: colors.systemBackground,
  },
});
