import React from "react";
import Svg, { Circle, Path, type SvgProps } from "react-native-svg";
import { useThemeColor } from "~/lib/useThemeColor";

interface SlidersIconProps extends SvgProps {
  solid?: boolean;
}

const SlidersIcon = ({
  color,
  stroke,
  solid = false,
  ...props
}: SlidersIconProps) => {
  const { mutedForeground } = useThemeColor("mutedForeground");
  const strokeColor = color ?? stroke ?? mutedForeground;
  const knobFill = solid ? strokeColor : "none";

  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" {...props}>
      <Path
        d="M3 7h9M18 7h3M3 17h3M12 17h9"
        stroke={strokeColor}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle
        cx={15}
        cy={7}
        r={3}
        fill={knobFill}
        stroke={strokeColor}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle
        cx={9}
        cy={17}
        r={3}
        fill={knobFill}
        stroke={strokeColor}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
};

export default SlidersIcon;
