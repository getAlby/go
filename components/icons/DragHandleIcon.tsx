import React from "react";
import Svg, { Circle, type SvgProps } from "react-native-svg";
import { useThemeColor } from "~/lib/useThemeColor";

const DragHandleIcon = ({ color, fill, ...props }: SvgProps) => {
  const { mutedForeground } = useThemeColor("mutedForeground");
  const fillColor = color ?? fill ?? mutedForeground;

  return (
    <Svg width={20} height={20} viewBox="0 0 20 20" fill="none" {...props}>
      <Circle cx={7} cy={4.5} r={1.5} fill={fillColor} />
      <Circle cx={13} cy={4.5} r={1.5} fill={fillColor} />
      <Circle cx={7} cy={10} r={1.5} fill={fillColor} />
      <Circle cx={13} cy={10} r={1.5} fill={fillColor} />
      <Circle cx={7} cy={15.5} r={1.5} fill={fillColor} />
      <Circle cx={13} cy={15.5} r={1.5} fill={fillColor} />
    </Svg>
  );
};

export default DragHandleIcon;
