import { useColorScheme as useNativewindColorScheme } from "nativewind";
import { useColorScheme as useSystemColorScheme } from "react-native";
import { useAppStore } from "~/lib/state/appStore";
import {
  type AppearanceMode,
  type ColorTheme,
  getColorThemeDefinition,
  resolveColorScheme,
} from "~/lib/themes";

export function useColorScheme() {
  const { setColorScheme: setNativewindColorScheme } =
    useNativewindColorScheme();
  const systemColorScheme = useSystemColorScheme();
  const preferredTheme = useAppStore((store) => store.theme);
  const colorTheme = useAppStore((store) => store.colorTheme);
  const setPreferredTheme = useAppStore((store) => store.setTheme);
  const setColorTheme = useAppStore((store) => store.setColorTheme);

  const themeDefinition = getColorThemeDefinition(colorTheme);
  const colorScheme = resolveColorScheme(
    colorTheme,
    preferredTheme,
    systemColorScheme,
  );
  const isDarkColorScheme = colorScheme === "dark";

  const toggleColorScheme = () => {
    if (themeDefinition.fixedMode) {
      return;
    }
    const nextMode: AppearanceMode = isDarkColorScheme ? "light" : "dark";
    setPreferredTheme(nextMode);
    setNativewindColorScheme(nextMode);
  };

  const applyPreferredTheme = (mode: AppearanceMode) => {
    if (themeDefinition.fixedMode) {
      return;
    }
    setPreferredTheme(mode);
    setNativewindColorScheme(mode);
  };

  const applyColorTheme = (nextTheme: ColorTheme) => {
    const nextDef = getColorThemeDefinition(nextTheme);
    setColorTheme(nextTheme);
    setNativewindColorScheme(nextDef.fixedMode ?? preferredTheme);
  };

  return {
    colorScheme,
    isDarkColorScheme,
    preferredTheme,
    colorTheme,
    themeDefinition,
    setColorScheme: setNativewindColorScheme,
    setPreferredTheme: applyPreferredTheme,
    setColorTheme: applyColorTheme,
    toggleColorScheme,
  };
}
