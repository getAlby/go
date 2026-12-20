import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { Platform, Pressable, View, type ViewStyle } from "react-native";
import { PrimaryButtonSurface } from "~/components/PrimaryButtonSurface";
import { TextClassContext } from "~/components/ui/text";
import { useColorScheme } from "~/lib/useColorScheme";
import { useThemeColor } from "~/lib/useThemeColor";
import { cn } from "~/lib/utils";

const buttonVariants = cva(
  "group flex items-center justify-center active:opacity-80",
  {
    variants: {
      variant: {
        default: "",
        secondary: "bg-background dark:bg-muted",
      },
      size: {
        default: "rounded-xl p-3",
        sm: "rounded-md px-3 py-2",
        lg: "rounded-2xl px-8 py-4",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

const buttonTextVariants = cva("", {
  variants: {
    variant: {
      default: "font-bold2 text-primary-foreground",
      secondary: "group-active:text-secondary-foreground",
    },
    size: {
      default: "font-medium2",
      sm: "",
      lg: Platform.select({
        ios: "ios:text-xl ios:sm:text-2xl font-bold2",
        android: "android:text-xl font-bold2",
      }),
    },
  },
  defaultVariants: {
    variant: "default",
    size: "default",
  },
});

type ButtonProps = React.ComponentProps<typeof Pressable> &
  VariantProps<typeof buttonVariants> & {
    size?: "default" | "sm" | "lg";
  };

function Button({ ref, className, variant, size, ...props }: ButtonProps) {
  const { primary, secondary, shadow } = useThemeColor(
    "primary",
    "secondary",
    "shadow",
  );
  const { themeDefinition } = useColorScheme();
  const [pressed, setPressed] = React.useState(false);

  const buttonEffect = themeDefinition.buttonEffect;
  const borderRadius = size === "lg" ? 16 : 12;
  const isSpecialSurface = buttonEffect !== "standard";

  const shadowStyle = Platform.select<ViewStyle>({
    // make sure bg color is applied to avoid RCTView errors
    ios:
      buttonEffect === "midnight"
        ? {
            shadowColor: shadow,
            shadowOpacity: 0.22,
            shadowOffset: { width: -1.5, height: -1.5 },
            shadowRadius: 8,
          }
        : {
            shadowColor: shadow,
            shadowOpacity: buttonEffect === "daylight" ? 0.2 : 0.4,
            shadowOffset: {
              width: 1.5,
              height: 1.5,
            },
            shadowRadius: buttonEffect === "daylight" ? 6 : 2,
          },
    android:
      buttonEffect === "midnight"
        ? { shadowColor: shadow, elevation: 0 }
        : {
            shadowColor: shadow,
            elevation: buttonEffect === "daylight" ? 2 : 3,
          },
  });

  return (
    <TextClassContext.Provider
      value={buttonTextVariants({
        variant,
        size,
      })}
    >
      {!variant || variant === "default" ? (
        <View
          className={cn(
            "bg-background",
            size === "lg" ? "rounded-2xl" : "rounded-xl flex-1",
          )}
          style={{
            ...(pressed && { transform: "scale(0.98)" }),
            ...shadowStyle,
          }}
        >
          <PrimaryButtonSurface
            buttonEffect={buttonEffect}
            primary={primary}
            secondary={secondary}
            borderRadius={borderRadius}
          >
            <Pressable
              className={cn(
                props.disabled && "opacity-50",
                buttonVariants({ variant, size, className }),
              )}
              ref={ref}
              role="button"
              onPressIn={() => setPressed(true)}
              onPressOut={() => setPressed(false)}
              {...props}
            />
          </PrimaryButtonSurface>
        </View>
      ) : (
        <Pressable
          className={cn(
            props.disabled && "opacity-50",
            isSpecialSurface
              ? "border border-border"
              : "border-0 border-transparent",
            buttonVariants({ variant, size, className }),
          )}
          style={{
            ...(pressed && { transform: "scale(0.98)" }),
            ...shadowStyle,
          }}
          onPressIn={() => setPressed(true)}
          onPressOut={() => setPressed(false)}
          ref={ref}
          role="button"
          {...props}
        />
      )}
    </TextClassContext.Provider>
  );
}

export { Button, buttonTextVariants, buttonVariants };
export type { ButtonProps };
