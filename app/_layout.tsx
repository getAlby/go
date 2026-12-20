import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import * as Sentry from "@sentry/react-native";
import * as Font from "expo-font";
import {
  DarkTheme,
  DefaultTheme,
  Slot,
  type Theme,
  ThemeProvider,
} from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { swrConfiguration } from "lib/swr";
import * as React from "react";
import { LogBox, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaView } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import { SWRConfig } from "swr";
import { toastConfig } from "~/components/ToastConfig";
import { NotificationProvider } from "~/context/Notification";
import { UserInactivityProvider } from "~/context/UserInactivity";
import "~/global.css";
import { SessionProvider } from "~/hooks/useSession";
import { IS_EXPO_GO } from "~/lib/constants";
import { errorToast } from "~/lib/errorToast";
import { isBiometricSupported } from "~/lib/isBiometricSupported";
import { sweepOrphanedWalletInfo } from "~/lib/notificationsNativeStorage";
import { useAppStore } from "~/lib/state/appStore";
import { getThemeCssVars, getThemePalette } from "~/lib/themes";
import { useColorScheme } from "~/lib/useColorScheme";
import { getPubkeyFromNWCUrl } from "~/lib/utils";
import { registerForPushNotificationsAsync } from "~/services/Notifications";

Sentry.init({
  dsn: process.env.SENTRY_DSN,
});

// Prevent the splash screen from auto-hiding before getting the color scheme.
SplashScreen.preventAutoHideAsync();

// expo-router calls Linking.createURL("/") without a scheme on startup, and expo-linking
// warns in dev because we register several schemes (lightning:, bitcoin:, nostr+walletconnect:, ...)
LogBox.ignoreLogs(["Linking found multiple possible URI schemes"]);

export const unstable_settings = {
  initialRouteName: "(app)/index",
};

export default Sentry.wrap(function RootLayout() {
  const {
    colorScheme,
    isDarkColorScheme,
    preferredTheme,
    colorTheme,
    themeDefinition,
    setColorScheme,
  } = useColorScheme();
  const [resourcesLoaded, setResourcesLoaded] = React.useState(false);

  const palette = React.useMemo(
    () => getThemePalette(colorTheme, colorScheme),
    [colorTheme, colorScheme],
  );
  const themeVars = React.useMemo(() => getThemeCssVars(palette), [palette]);
  const navigationTheme: Theme = React.useMemo(() => {
    const base = isDarkColorScheme ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: palette.primary,
        background: palette.background,
        card: palette.background,
        text: palette.foreground,
        border: palette.border,
        notification: palette.primary,
      },
    };
  }, [isDarkColorScheme, palette]);

  async function loadFonts() {
    await Font.loadAsync({
      CourierPrime: require("./../assets/fonts/CourierPrime-Regular.ttf"),
      OpenRunde: require("./../assets/fonts/OpenRunde-Regular.otf"),
      "OpenRunde-Medium": require("./../assets/fonts/OpenRunde-Medium.otf"),
      "OpenRunde-Semibold": require("./../assets/fonts/OpenRunde-Semibold.otf"),
      "OpenRunde-Bold": require("./../assets/fonts/OpenRunde-Bold.otf"),
    });
  }

  async function checkBiometricStatus() {
    const isSupported = await isBiometricSupported();
    if (!isSupported) {
      useAppStore.getState().setSecurityEnabled(false);
    }
  }

  // TODO: Do not prompt the user at all if FCM is disabled
  async function checkAndPromptForNotifications() {
    const isEnabled = useAppStore.getState().isNotificationsEnabled;
    // prompt the user to enable notifications on first open
    if (isEnabled === null) {
      const enabled = await registerForPushNotificationsAsync();
      useAppStore.getState().setNotificationsEnabled(enabled);
    }
  }

  // Removes any stored notification data for wallets that no longer exist
  // in the app (e.g. left behind by a previous app version).
  async function sweepOrphanedNotificationData() {
    const activePublicKeys = useAppStore
      .getState()
      .wallets.map((wallet) =>
        getPubkeyFromNWCUrl(wallet.nostrWalletConnectUrl ?? ""),
      )
      .filter((publicKey): publicKey is string => !!publicKey);
    await sweepOrphanedWalletInfo(activePublicKeys);
  }

  React.useEffect(() => {
    setColorScheme(themeDefinition.fixedMode ?? preferredTheme);
  }, [themeDefinition.fixedMode, preferredTheme, setColorScheme]);

  React.useEffect(() => {
    const init = async () => {
      try {
        await Promise.all([loadFonts(), checkBiometricStatus()]);
      } finally {
        setResourcesLoaded(true);
        try {
          if (!IS_EXPO_GO) {
            await checkAndPromptForNotifications();
            await sweepOrphanedNotificationData();
          }
        } catch (error) {
          errorToast(error, "Failed to set up notifications");
        } finally {
          SplashScreen.hide();
        }
      }
    };

    init();
  }, []);

  if (!resourcesLoaded) {
    return null;
  }

  return (
    <SWRConfig value={swrConfiguration}>
      <NotificationProvider>
        <ThemeProvider value={navigationTheme}>
          <View className="flex-1 bg-background" style={themeVars}>
            <StatusBar style={isDarkColorScheme ? "light" : "dark"} />
            <SafeAreaView
              className="w-full h-full bg-background"
              edges={["bottom", "left", "right"]}
            >
              <GestureHandlerRootView>
                <BottomSheetModalProvider>
                  <UserInactivityProvider>
                    <SessionProvider>
                      <Slot />
                    </SessionProvider>
                  </UserInactivityProvider>
                  <Toast
                    config={toastConfig}
                    position="bottom"
                    bottomOffset={100}
                    topOffset={100}
                  />
                </BottomSheetModalProvider>
              </GestureHandlerRootView>
            </SafeAreaView>
          </View>
        </ThemeProvider>
      </NotificationProvider>
    </SWRConfig>
  );
});
