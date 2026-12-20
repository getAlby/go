import * as React from "react";
import { type StyleProp, type ViewStyle } from "react-native";
import { LinearGradient } from "~/components/LinearGradient";
import { type ButtonEffect } from "~/lib/themes";
import { cn } from "~/lib/utils";

type PrimaryButtonSurfaceProps = {
  buttonEffect: ButtonEffect;
  primary: string;
  secondary: string;
  borderRadius: number;
  className?: string;
  innerClassName?: string;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
};

export function PrimaryButtonSurface({
  buttonEffect,
  primary,
  secondary,
  borderRadius,
  className,
  innerClassName,
  style,
  children,
}: PrimaryButtonSurfaceProps) {
  if (buttonEffect === "midnight") {
    return (
      <LinearGradient
        key="midnight"
        colors={[
          "rgba(96, 165, 250, 0.62)",
          "rgba(59, 130, 246, 0.18)",
          "rgba(15, 23, 42, 0.06)",
          "rgba(0, 0, 0, 0)",
        ]}
        locations={[0, 0.36, 0.72, 1]}
        start={[0, 0]}
        end={[1, 1]}
        className={className}
        style={[{ padding: 1, borderRadius }, style]}
      >
        <LinearGradient
          colors={["#122952", "#09162D", "#040812", "#020306"]}
          locations={[0, 0.34, 0.7, 1]}
          start={[0, 0]}
          end={[0.9, 0.9]}
          className={cn("overflow-hidden", innerClassName)}
          style={{ borderRadius: Math.max(0, borderRadius - 1) }}
        >
          {children}
        </LinearGradient>
      </LinearGradient>
    );
  }

  if (buttonEffect === "daylight") {
    return (
      <LinearGradient
        key="daylight"
        colors={[
          "rgba(56, 189, 248, 0.85)",
          "rgba(125, 211, 252, 0.62)",
          "rgba(186, 230, 253, 0.42)",
          "rgba(224, 242, 254, 0.62)",
        ]}
        locations={[0, 0.38, 0.72, 1]}
        start={[0, 0]}
        end={[1, 1]}
        className={className}
        style={[{ padding: 1.5, borderRadius }, style]}
      >
        <LinearGradient
          colors={["#D4EEFE", "#E8F6FE", "#F8FCFF", "#FFFFFF"]}
          locations={[0, 0.36, 0.74, 1]}
          start={[0, 0]}
          end={[0.9, 0.9]}
          className={cn("overflow-hidden", innerClassName)}
          style={{ borderRadius: Math.max(0, borderRadius - 1.5) }}
        >
          {children}
        </LinearGradient>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient
      key="standard"
      colors={[secondary, primary]}
      locations={[0, 1]}
      start={[0, 0]}
      end={[1, 1]}
      className={cn("overflow-hidden", className, innerClassName)}
      style={[
        {
          borderRadius,
          borderWidth: 1,
          borderColor: secondary,
        },
        style,
      ]}
    >
      {children}
    </LinearGradient>
  );
}
