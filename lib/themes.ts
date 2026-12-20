import { vars } from "nativewind";

export type AppearanceMode = "light" | "dark" | "system";
export type ResolvedColorScheme = "light" | "dark";
export type ColorTheme =
  | "alby"
  | "nostr"
  | "bitcoin"
  | "matrix"
  | "stone"
  | "midnight"
  | "daylight";
export type ButtonEffect = "standard" | "midnight" | "daylight";

export interface ThemePalette {
  background: string;
  foreground: string;
  overlay: string;
  border: string;
  shadow: string;
  logoPrimary: string;
  logoSecondary: string;
  primary: string;
  secondary: string;
  primaryForeground: string;
  secondaryForeground: string;
  accentForeground: string;
  muted: string;
  mutedForeground: string;
  receive: string;
  receiveForeground: string;
  sent: string;
  sentForeground: string;
  destructive: string;
  destructiveForeground: string;
  pending: string;
  pendingForeground: string;
  info: string;
  infoForeground: string;
  infoBorder: string;
  warning: string;
  warningForeground: string;
  warningBorder: string;
  error: string;
  errorForeground: string;
  errorBorder: string;
  card: string;
  text: string;
  notification: string;
}

export interface ColorThemeDefinition {
  id: ColorTheme;
  name: string;
  swatch: string;
  fixedMode?: ResolvedColorScheme;
  buttonEffect: ButtonEffect;
  featured?: boolean;
  light?: ThemePalette;
  dark?: ThemePalette;
}

const SHARED_SEMANTIC_LIGHT = {
  overlay: "#00000060",
  logoPrimary: "#202020",
  logoSecondary: "#FFC800",
  receive: "#22C45E",
  receiveForeground: "#DBFBE6",
  sent: "#F97316",
  sentForeground: "#FFEDD5",
  destructive: "#EF4444",
  destructiveForeground: "#FEE2E2",
  pending: "#3B82F6",
  pendingForeground: "#DBEAFE",
  info: "#1D4ED8",
  infoForeground: "#EFF6FF",
  infoBorder: "#DBEAFE",
  warning: "#C2410C",
  warningForeground: "#FFF7ED",
  warningBorder: "#FFEDD5",
  error: "#B91C1C",
  errorForeground: "#FEF2F2",
  errorBorder: "#FEE2E2",
  text: "",
  notification: "",
} as const;

const SHARED_SEMANTIC_DARK = {
  overlay: "#FFFFFF20",
  logoPrimary: "#FFFFFF",
  logoSecondary: "#FFE480",
  receive: "#14B8A6",
  receiveForeground: "#022C22",
  sent: "#F59E0B",
  sentForeground: "#451A03",
  destructive: "#F43F5E",
  destructiveForeground: "#4C0519",
  pending: "#0EA5E9",
  pendingForeground: "#082F49",
  info: "#93C5FD",
  infoForeground: "#1E3A8A",
  infoBorder: "#3659B9",
  warning: "#FDBA74",
  warningForeground: "#7C2D12",
  warningBorder: "#C16242",
  error: "#FCA5A5",
  errorForeground: "#7F1D1D",
  errorBorder: "#C24141",
  text: "",
  notification: "",
} as const;

export const COLOR_THEMES: readonly ColorThemeDefinition[] = [
  {
    id: "alby",
    name: "Alby",
    swatch: "#FFC800",
    buttonEffect: "standard",
    featured: true,
    light: {
      ...SHARED_SEMANTIC_LIGHT,
      background: "#F9FAFB",
      foreground: "#374151",
      border: "#E2E7ED",
      shadow: "#6F8CB0",
      primary: "#FFC800",
      secondary: "#FFE480",
      primaryForeground: "#374151",
      secondaryForeground: "#6B7280",
      accentForeground: "#374151",
      muted: "#E4E6EA",
      mutedForeground: "#9BA2AE",
      card: "#FFFFFF",
    },
    dark: {
      ...SHARED_SEMANTIC_DARK,
      background: "#0A0B0C",
      foreground: "#E3E3E3",
      border: "#2E3033",
      shadow: "#000000",
      primary: "#FFC800",
      secondary: "#FFE480",
      primaryForeground: "#374151",
      secondaryForeground: "#BABABA",
      accentForeground: "#374151",
      muted: "#242424",
      mutedForeground: "#858585",
      card: "#0A0B0C",
    },
  },
  {
    id: "nostr",
    name: "Nostr",
    swatch: "#C042EB",
    buttonEffect: "standard",
    light: {
      ...SHARED_SEMANTIC_LIGHT,
      background: "#FDF8FF",
      foreground: "#31183D",
      border: "#E8D4F2",
      shadow: "#9C27D6",
      primary: "#9324D4",
      secondary: "#D452F0",
      primaryForeground: "#FFFFFF",
      secondaryForeground: "#7A598A",
      accentForeground: "#FFFFFF",
      muted: "#F3E8F8",
      mutedForeground: "#A486B3",
      receive: "#16A34A",
      receiveForeground: "#E4F8EC",
      sent: "#EA580C",
      sentForeground: "#FDECE2",
      card: "#FFFFFF",
    },
    dark: {
      ...SHARED_SEMANTIC_DARK,
      background: "#0E0812",
      foreground: "#F4ECF8",
      border: "#382245",
      shadow: "#000000",
      primary: "#9624D6",
      secondary: "#D956F2",
      primaryForeground: "#FFFFFF",
      secondaryForeground: "#BEA4CC",
      accentForeground: "#FFFFFF",
      muted: "#211529",
      mutedForeground: "#896B99",
      receive: "#2DD4BF",
      receiveForeground: "#0A2A29",
      sent: "#FB923C",
      sentForeground: "#381B12",
      card: "#0E0812",
    },
  },
  {
    id: "bitcoin",
    name: "Bitcoin",
    swatch: "#EA530B",
    buttonEffect: "standard",
    light: {
      ...SHARED_SEMANTIC_LIGHT,
      background: "#FFF9F5",
      foreground: "#2B160C",
      border: "#EDD6C8",
      shadow: "#E04908",
      primary: "#E04908",
      secondary: "#FF7D24",
      primaryForeground: "#FFFFFF",
      secondaryForeground: "#7D5B4B",
      accentForeground: "#FFFFFF",
      muted: "#F5E7DF",
      mutedForeground: "#AD8C7B",
      receive: "#15803D",
      receiveForeground: "#E2F7E9",
      sent: "#EA580C",
      sentForeground: "#FDE8D8",
      card: "#FFFFFF",
    },
    dark: {
      ...SHARED_SEMANTIC_DARK,
      background: "#0E0907",
      foreground: "#F5ECE8",
      border: "#3B281F",
      shadow: "#000000",
      primary: "#DF4808",
      secondary: "#FF7D24",
      primaryForeground: "#FFFFFF",
      secondaryForeground: "#C2ABA0",
      accentForeground: "#FFFFFF",
      muted: "#241914",
      mutedForeground: "#8F766A",
      receive: "#22C55E",
      receiveForeground: "#092614",
      sent: "#FB923C",
      sentForeground: "#33170A",
      card: "#0E0907",
    },
  },
  {
    id: "matrix",
    name: "Matrix",
    swatch: "#00D45A",
    buttonEffect: "standard",
    light: {
      ...SHARED_SEMANTIC_LIGHT,
      background: "#F3FAF5",
      foreground: "#0B2917",
      border: "#C4E3CE",
      shadow: "#00B84F",
      primary: "#00C254",
      secondary: "#3AE67D",
      primaryForeground: "#04210F",
      secondaryForeground: "#346B49",
      accentForeground: "#04210F",
      muted: "#DFF0E5",
      mutedForeground: "#6D987D",
      receive: "#059669",
      receiveForeground: "#D8F5E8",
      sent: "#D97706",
      sentForeground: "#FEF0D5",
      card: "#FFFFFF",
    },
    dark: {
      ...SHARED_SEMANTIC_DARK,
      background: "#040A06",
      foreground: "#D1FAE0",
      border: "#183D25",
      shadow: "#000000",
      primary: "#00C954",
      secondary: "#39FF88",
      primaryForeground: "#031A0B",
      secondaryForeground: "#68C98C",
      accentForeground: "#031A0B",
      muted: "#0D2114",
      mutedForeground: "#3D7A54",
      receive: "#22C55E",
      receiveForeground: "#072613",
      sent: "#F59E0B",
      sentForeground: "#2E1C05",
      card: "#040A06",
    },
  },
  {
    id: "stone",
    name: "Stone",
    swatch: "#64748B",
    buttonEffect: "standard",
    light: {
      ...SHARED_SEMANTIC_LIGHT,
      background: "#F8FAFC",
      foreground: "#1E293B",
      border: "#CBD5E1",
      shadow: "#475569",
      primary: "#475569",
      secondary: "#64748B",
      primaryForeground: "#F8FAFC",
      secondaryForeground: "#64748B",
      accentForeground: "#F8FAFC",
      muted: "#E2E8F0",
      mutedForeground: "#94A3B8",
      receive: "#10B981",
      receiveForeground: "#E3F4EE",
      sent: "#D97706",
      sentForeground: "#F7EFE2",
      card: "#FFFFFF",
    },
    dark: {
      ...SHARED_SEMANTIC_DARK,
      background: "#0A0D12",
      foreground: "#E2E8F0",
      border: "#2B3544",
      shadow: "#000000",
      primary: "#334155",
      secondary: "#52627A",
      primaryForeground: "#F1F5F9",
      secondaryForeground: "#94A3B8",
      accentForeground: "#F1F5F9",
      muted: "#1A212C",
      mutedForeground: "#64748B",
      receive: "#34D399",
      receiveForeground: "#0E241E",
      sent: "#F59E0B",
      sentForeground: "#291E0E",
      card: "#0A0D12",
    },
  },
  {
    id: "midnight",
    name: "Midnight",
    swatch: "#3B82F6",
    fixedMode: "dark",
    buttonEffect: "midnight",
    dark: {
      ...SHARED_SEMANTIC_DARK,
      background: "#000000",
      foreground: "#E8F0FF",
      border: "#15233A",
      shadow: "#3B82F6",
      primary: "#3B82F6",
      secondary: "#60A5FA",
      primaryForeground: "#EDF4FF",
      secondaryForeground: "#8A9BB8",
      accentForeground: "#FFFFFF",
      muted: "#0A0F18",
      mutedForeground: "#4C5E7A",
      receive: "#2DD4BF",
      receiveForeground: "#04231E",
      sent: "#FB923C",
      sentForeground: "#2A1506",
      card: "#111A2B",
    },
  },
  {
    id: "daylight",
    name: "Daylight",
    swatch: "#38BDF8",
    fixedMode: "light",
    buttonEffect: "daylight",
    light: {
      ...SHARED_SEMANTIC_LIGHT,
      background: "#FFFFFF",
      foreground: "#0F172A",
      border: "#DCEAFE",
      shadow: "#38BDF8",
      primary: "#0EA5E9",
      secondary: "#38BDF8",
      primaryForeground: "#0C4A6E",
      secondaryForeground: "#5B708B",
      accentForeground: "#FFFFFF",
      muted: "#EFF6FF",
      mutedForeground: "#8CA3BD",
      receive: "#10B981",
      receiveForeground: "#ECFDF5",
      sent: "#F97316",
      sentForeground: "#FFF7ED",
      card: "#FFFFFF",
    },
  },
];

const COLOR_THEME_MAP: Record<ColorTheme, ColorThemeDefinition> =
  COLOR_THEMES.reduce(
    (acc, theme) => {
      acc[theme.id] = theme;
      return acc;
    },
    Object.create(null) as Record<ColorTheme, ColorThemeDefinition>,
  );

export function isColorTheme(value: unknown): value is ColorTheme {
  return (
    typeof value === "string" &&
    Object.prototype.hasOwnProperty.call(COLOR_THEME_MAP, value)
  );
}

export function isAppearanceMode(value: unknown): value is AppearanceMode {
  return value === "light" || value === "dark" || value === "system";
}

export function getColorThemeDefinition(
  colorTheme: ColorTheme,
): ColorThemeDefinition {
  return COLOR_THEME_MAP[colorTheme] ?? COLOR_THEME_MAP.alby;
}

export function resolveColorScheme(
  colorTheme: ColorTheme,
  preferredMode: AppearanceMode | null | undefined,
  systemScheme: string | null | undefined,
): ResolvedColorScheme {
  const def = getColorThemeDefinition(colorTheme);
  if (def.fixedMode) {
    return def.fixedMode;
  }
  if (preferredMode === "light" || preferredMode === "dark") {
    return preferredMode;
  }
  return systemScheme === "dark" ? "dark" : "light";
}

export function getThemePalette(
  colorTheme: ColorTheme,
  mode: ResolvedColorScheme,
): ThemePalette {
  const def = getColorThemeDefinition(colorTheme);
  const resolvedMode = def.fixedMode ?? mode;
  const palette = def[resolvedMode] ?? def.dark ?? def.light;
  if (!palette) {
    return COLOR_THEME_MAP.alby[resolvedMode]!;
  }
  return palette;
}

export function getThemeCssVars(palette: ThemePalette) {
  return vars({
    "--background": palette.background,
    "--foreground": palette.foreground,
    "--overlay": palette.overlay,
    "--border": palette.border,
    "--shadow": palette.shadow,
    "--logo-primary": palette.logoPrimary,
    "--logo-secondary": palette.logoSecondary,
    "--primary": palette.primary,
    "--secondary": palette.secondary,
    "--primary-foreground": palette.primaryForeground,
    "--secondary-foreground": palette.secondaryForeground,
    "--muted": palette.muted,
    "--muted-foreground": palette.mutedForeground,
    "--receive": palette.receive,
    "--receive-foreground": palette.receiveForeground,
    "--sent": palette.sent,
    "--sent-foreground": palette.sentForeground,
    "--destructive": palette.destructive,
    "--destructive-foreground": palette.destructiveForeground,
    "--pending": palette.pending,
    "--pending-foreground": palette.pendingForeground,
    "--warning": palette.warning,
    "--warning-foreground": palette.warningForeground,
    "--warning-border": palette.warningBorder,
  });
}
