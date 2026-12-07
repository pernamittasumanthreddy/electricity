import React from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ActualVsPredictedPoint } from "../types";
import { CHART_AXIS_PROPS, CHART_GRID_PROPS, CHART_TOOLTIP_STYLE } from "./chartTheme";

export const ActualVsPredictedChart: React.FC<{
  data: ActualVsPredictedPoint[];
}> = ({ data }) => (
  <ResponsiveContainer width="100%" height="100%">
    <LineChart data={data}>
      <CartesianGrid {...CHART_GRID_PROPS} />
      <XAxis
        dataKey="timestamp"
        tickFormatter={(v) => String(v).slice(11, 16)}
        stroke="#A3AD9F"
        fontSize={10}
      />
      <YAxis {...CHART_AXIS_PROPS} />
      <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
      <Legend />
      <Line
        type="monotone"
        dataKey="actual_kwh"
        name="Actual kWh"
        stroke="#F5F7F0"
        strokeWidth={2}
        dot={false}
      />
      <Line
        type="monotone"
        dataKey="predicted_kwh"
        name="Predicted kWh"
        stroke="#B7F56A"
        strokeWidth={2}
        strokeDasharray="4 4"
        dot={false}
      />
    </LineChart>
  </ResponsiveContainer>
);
