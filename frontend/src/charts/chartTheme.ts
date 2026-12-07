import React from "react";

export const CHART_GRID_PROPS = {
  stroke: "#303B2F",
  strokeDasharray: "3 3",
  vertical: false,
} as const;

export const CHART_TOOLTIP_STYLE: React.CSSProperties = {
  backgroundColor: "#101510",
  borderColor: "#303B2F",
  borderRadius: "12px",
  color: "#F5F7F0",
  fontSize: "12px",
};

export const CHART_AXIS_PROPS = {
  stroke: "#A3AD9F",
  fontSize: 11,
} as const;
