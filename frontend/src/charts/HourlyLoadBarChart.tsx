import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CHART_AXIS_PROPS, CHART_GRID_PROPS, CHART_TOOLTIP_STYLE } from "./chartTheme";

interface HourlyLoadPoint {
  label: string;
  avg_kwh: number;
}

export const HourlyLoadBarChart: React.FC<{ data: HourlyLoadPoint[] }> = ({ data }) => (
  <ResponsiveContainer width="100%" height="100%">
    <BarChart data={data}>
      <CartesianGrid {...CHART_GRID_PROPS} />
      <XAxis dataKey="label" stroke="#A3AD9F" fontSize={10} interval={2} />
      <YAxis {...CHART_AXIS_PROPS} />
      <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
      <Bar dataKey="avg_kwh" name="Avg Hourly kWh" fill="#B7F56A" radius={[4, 4, 0, 0]} />
    </BarChart>
  </ResponsiveContainer>
);
