import {
  COLOR_THEMES,
  getColorThemeDefinition,
  getThemePalette,
  isAppearanceMode,
  isColorTheme,
  resolveColorScheme,
} from "../themes";

jest.mock("nativewind", () => ({
  vars: (variables: Record<string, string>) => variables,
}));

describe("themes", () => {
  it("exposes all 7 color themes in expected order", () => {
    expect(COLOR_THEMES.map((t) => t.id)).toEqual([
      "alby",
      "nostr",
      "bitcoin",
      "matrix",
      "stone",
      "midnight",
      "daylight",
    ]);
    expect(COLOR_THEMES.map((t) => t.name)).toEqual([
      "Alby",
      "Nostr",
      "Bitcoin",
      "Matrix",
      "Stone",
      "Midnight",
      "Daylight",
    ]);
  });

  it("validates color themes and appearance modes", () => {
    expect(isColorTheme("alby")).toBe(true);
    expect(isColorTheme("stone")).toBe(true);
    expect(isColorTheme("midnight")).toBe(true);
    expect(isColorTheme("daylight")).toBe(true);
    expect(isColorTheme("space")).toBe(false);
    expect(isColorTheme("mono")).toBe(false);
    expect(isColorTheme("constructor")).toBe(false);
    expect(isColorTheme("__proto__")).toBe(false);
    expect(isColorTheme("toString")).toBe(false);
    expect(isColorTheme(null)).toBe(false);

    expect(isAppearanceMode("system")).toBe(true);
    expect(isAppearanceMode("light")).toBe(true);
    expect(isAppearanceMode("dark")).toBe(true);
    expect(isAppearanceMode("auto")).toBe(false);
  });

  it("enforces fixedMode for Midnight (dark) and Daylight (light)", () => {
    expect(resolveColorScheme("midnight", "light", "light")).toBe("dark");
    expect(resolveColorScheme("midnight", "system", "light")).toBe("dark");
    expect(resolveColorScheme("daylight", "dark", "dark")).toBe("light");
    expect(resolveColorScheme("daylight", "system", "dark")).toBe("light");
  });

  it("resolves preferred appearance mode and system fallback for dual-mode themes", () => {
    expect(resolveColorScheme("alby", "dark", "light")).toBe("dark");
    expect(resolveColorScheme("nostr", "light", "dark")).toBe("light");
    expect(resolveColorScheme("stone", "system", "dark")).toBe("dark");
    expect(resolveColorScheme("bitcoin", "system", "light")).toBe("light");
    expect(resolveColorScheme("matrix", "system", null)).toBe("light");
  });

  it("returns valid palettes for every theme in both modes", () => {
    for (const theme of COLOR_THEMES) {
      const light = getThemePalette(theme.id, "light");
      const dark = getThemePalette(theme.id, "dark");
      expect(light.background).toBeTruthy();
      expect(light.primary).toBeTruthy();
      expect(light.primaryForeground).toBeTruthy();
      expect(dark.background).toBeTruthy();
      expect(dark.primary).toBeTruthy();
      expect(dark.primaryForeground).toBeTruthy();
      expect(light.logoSecondary).toBe(
        theme.fixedMode === "dark" ? "#FFE480" : "#FFC800",
      );
      expect(dark.logoSecondary).toBe(
        theme.fixedMode === "light" ? "#FFC800" : "#FFE480",
      );
    }

    expect(getThemePalette("midnight", "light").background).toBe("#000000");
    expect(getThemePalette("daylight", "dark").background).toBe("#FFFFFF");
    expect(getColorThemeDefinition("midnight").buttonEffect).toBe("midnight");
    expect(getColorThemeDefinition("daylight").buttonEffect).toBe("daylight");
  });
});
