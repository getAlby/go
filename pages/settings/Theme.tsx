import * as Haptics from "expo-haptics";
import React from "react";
import { Platform, Pressable, ScrollView, View } from "react-native";
import CheckIcon from "~/components/icons/CheckIcon";
import LargeArrowDown from "~/components/icons/LargeArrowDown";
import LargeArrowUp from "~/components/icons/LargeArrowUp";
import { PrimaryButtonSurface } from "~/components/PrimaryButtonSurface";
import Screen from "~/components/Screen";
import { Text } from "~/components/ui/text";
import {
  type AppearanceMode,
  COLOR_THEMES,
  type ColorThemeDefinition,
  getThemePalette,
} from "~/lib/themes";
import { useColorScheme } from "~/lib/useColorScheme";
import { useThemeColor } from "~/lib/useThemeColor";
import { cn } from "~/lib/utils";

const APPEARANCE_OPTIONS: readonly { id: AppearanceMode; label: string }[] = [
  { id: "system", label: "System" },
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
];

export function Theme() {
  const {
    colorScheme,
    preferredTheme,
    colorTheme,
    themeDefinition,
    setPreferredTheme,
    setColorTheme,
  } = useColorScheme();
  const { primary, card } = useThemeColor("primary", "card");

  const featuredTheme = COLOR_THEMES.find((t) => t.featured);
  const gridThemes = COLOR_THEMES.filter((t) => !t.featured);
  const gridRows: ColorThemeDefinition[][] = [];
  for (let i = 0; i < gridThemes.length; i += 2) {
    gridRows.push(gridThemes.slice(i, i + 2));
  }

  const handleSelectMode = (mode: AppearanceMode) => {
    if (themeDefinition.fixedMode) {
      return;
    }
    Haptics.selectionAsync().catch(() => {});
    setPreferredTheme(mode);
  };

  const handleSelectTheme = (themeDef: ColorThemeDefinition) => {
    Haptics.selectionAsync().catch(() => {});
    setColorTheme(themeDef.id);
  };

  return (
    <>
      <Screen title="Theme" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerClassName="px-6 pt-4 pb-8 gap-6"
      >
        <View className="gap-2">
          <Text className="text-xs font-bold2 uppercase tracking-wider text-muted-foreground">
            Appearance
          </Text>
          <View className="flex-row rounded-2xl bg-muted p-1 gap-1">
            {APPEARANCE_OPTIONS.map((option) => {
              const isActive = themeDefinition.fixedMode
                ? option.id === themeDefinition.fixedMode
                : preferredTheme === option.id;
              const isDisabled = Boolean(
                themeDefinition.fixedMode &&
                  option.id !== themeDefinition.fixedMode,
              );

              return (
                <Pressable
                  key={option.id}
                  disabled={isDisabled}
                  accessibilityRole="button"
                  accessibilityState={{
                    selected: isActive,
                    disabled: isDisabled,
                  }}
                  onPress={() => handleSelectMode(option.id)}
                  className={cn(
                    "flex-1 items-center justify-center rounded-xl py-2.5",
                    isDisabled && "opacity-35",
                  )}
                  style={
                    isActive
                      ? {
                          backgroundColor: card,
                          ...Platform.select({
                            ios: {
                              shadowColor: "#000000",
                              shadowOpacity: 0.14,
                              shadowOffset: { width: 0, height: 1 },
                              shadowRadius: 2,
                            },
                            android: {
                              elevation: 1,
                            },
                          }),
                        }
                      : undefined
                  }
                >
                  <Text
                    className={cn(
                      "text-sm font-semibold2",
                      isActive
                        ? "text-foreground"
                        : "text-secondary-foreground",
                    )}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View className="gap-3">
          <Text className="text-xs font-bold2 uppercase tracking-wider text-muted-foreground">
            Color Theme
          </Text>

          {featuredTheme && (
            <FeaturedThemeCard
              theme={featuredTheme}
              previewMode={featuredTheme.fixedMode ?? colorScheme}
              selected={colorTheme === featuredTheme.id}
              activeBorderColor={primary}
              onPress={() => handleSelectTheme(featuredTheme)}
            />
          )}

          <View className="gap-3">
            {gridRows.map((row, rowIndex) => (
              <View key={rowIndex} className="flex-row gap-3">
                {row.map((theme) => (
                  <ThemePreviewCard
                    key={theme.id}
                    theme={theme}
                    previewMode={theme.fixedMode ?? colorScheme}
                    selected={colorTheme === theme.id}
                    activeBorderColor={primary}
                    onPress={() => handleSelectTheme(theme)}
                  />
                ))}
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </>
  );
}

function FeaturedThemeCard({
  theme,
  previewMode,
  selected,
  activeBorderColor,
  onPress,
}: {
  theme: ColorThemeDefinition;
  previewMode: "light" | "dark";
  selected: boolean;
  activeBorderColor: string;
  onPress: () => void;
}) {
  const palette = getThemePalette(theme.id, previewMode);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      className="flex-row items-center rounded-2xl px-4 py-3.5 gap-3 active:opacity-85"
      style={{
        backgroundColor: palette.background,
        borderWidth: 2,
        borderColor: selected ? activeBorderColor : palette.border,
      }}
    >
      <View className="flex-1 gap-0.5">
        <Text
          className="text-base font-bold2"
          style={{ color: palette.foreground }}
        >
          {theme.name}
        </Text>
        <Text
          className="text-xs font-medium2"
          style={{ color: palette.secondaryForeground }}
        >
          Default
        </Text>
      </View>

      <View className="flex-row items-center gap-3">
        <Text
          className="text-base font-bold2"
          style={{ color: palette.foreground }}
        >
          <Text style={{ color: palette.secondaryForeground }}>₿</Text> 210k
        </Text>

        <View className="flex-row gap-1.5">
          <MiniPreviewButton theme={theme} palette={palette} direction="down" />
          <MiniPreviewButton theme={theme} palette={palette} direction="up" />
        </View>

        <View className="w-5 h-5 items-center justify-center">
          {selected && (
            <View
              className="w-5 h-5 rounded-full items-center justify-center"
              style={{ backgroundColor: palette.primary }}
            >
              <CheckIcon
                width={11}
                height={11}
                color={palette.accentForeground}
              />
            </View>
          )}
        </View>
      </View>
    </Pressable>
  );
}

function ThemePreviewCard({
  theme,
  previewMode,
  selected,
  activeBorderColor,
  onPress,
}: {
  theme: ColorThemeDefinition;
  previewMode: "light" | "dark";
  selected: boolean;
  activeBorderColor: string;
  onPress: () => void;
}) {
  const palette = getThemePalette(theme.id, previewMode);
  const subtitle =
    theme.fixedMode === "dark"
      ? "Dark only"
      : theme.fixedMode === "light"
        ? "Light only"
        : undefined;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      className="flex-1 rounded-2xl p-3 justify-between gap-2.5 active:opacity-85"
      style={{
        backgroundColor: palette.background,
        borderWidth: 2,
        borderColor: selected ? activeBorderColor : palette.border,
      }}
    >
      <View className="flex-row items-start justify-between gap-1">
        <View className="flex-1">
          <Text
            className="text-base font-bold2"
            style={{ color: palette.foreground }}
          >
            {theme.name}
          </Text>
          {subtitle && (
            <Text
              className="text-xs font-medium2"
              style={{ color: palette.secondaryForeground }}
            >
              {subtitle}
            </Text>
          )}
        </View>
        {selected && (
          <View
            className="w-5 h-5 rounded-full items-center justify-center"
            style={{ backgroundColor: palette.primary }}
          >
            <CheckIcon
              width={11}
              height={11}
              color={palette.accentForeground}
            />
          </View>
        )}
      </View>

      <Text
        className="text-base font-bold2 text-center"
        style={{ color: palette.foreground }}
      >
        <Text style={{ color: palette.secondaryForeground }}>₿</Text> 210k
      </Text>

      <View className="flex-row gap-2">
        <MiniPreviewButton
          theme={theme}
          palette={palette}
          direction="down"
          flex
        />
        <MiniPreviewButton
          theme={theme}
          palette={palette}
          direction="up"
          flex
        />
      </View>
    </Pressable>
  );
}

function MiniPreviewButton({
  theme,
  palette,
  direction,
  flex,
}: {
  theme: ColorThemeDefinition;
  palette: ReturnType<typeof getThemePalette>;
  direction: "down" | "up";
  flex?: boolean;
}) {
  return (
    <PrimaryButtonSurface
      buttonEffect={theme.buttonEffect}
      primary={palette.primary}
      secondary={palette.secondary}
      borderRadius={8}
      className={flex ? "flex-1" : undefined}
      style={flex ? undefined : { width: 36 }}
      innerClassName="h-7 items-center justify-center"
    >
      {direction === "down" ? (
        <LargeArrowDown
          width={13}
          height={13}
          color={palette.primaryForeground}
        />
      ) : (
        <LargeArrowUp
          width={13}
          height={13}
          color={palette.primaryForeground}
        />
      )}
    </PrimaryButtonSurface>
  );
}
