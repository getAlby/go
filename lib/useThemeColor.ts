import { getThemePalette, type ThemePalette } from "~/lib/themes";
import { useColorScheme } from "~/lib/useColorScheme";

export type ThemeColor = keyof ThemePalette;

export function useThemeColor<C extends ThemeColor>(...colors: C[]) {
  const { colorScheme, colorTheme } = useColorScheme();
  const theme = getThemePalette(colorTheme, colorScheme);

  return colors.reduce(
    (acc, color) => {
      acc[color] = theme[color];
      return acc;
    },
    {} as Record<C, string>,
  );
}
