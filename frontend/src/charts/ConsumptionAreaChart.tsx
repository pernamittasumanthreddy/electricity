import React from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CHART_AXIS_PROPS, CHART_GRID_PROPS, CHART_TOOLTIP_STYLE } from "./chartTheme";

interface ConsumptionPoint {
  label: string;
  consumption_kwh: number;
}

export const ConsumptionAreaChart: React.FC<{
  data: ConsumptionPoint[];
  gradientId?: string;
}> = ({ data, gradientId = "energyLoadGrad" }) => (
  <ResponsiveContainer width="100%" height="100%">
    <AreaChart data={data}>
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="5%" stopColor="#B7F56A" stopOpacity={0.35} />
          <stop offset="95%" stopColor="#B7F56A" stopOpacity={0} />
        </linearGradient>
      </defs>
      <CartesianGrid {...CHART_GRID_PROPS} />
      <XAxis dataKey="label" {...CHART_AXIS_PROPS} />
      <YAxis {...CHART_AXIS_PROPS} />
      <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
      <Area
        type="monotone"
        dataKey="consumption_kwh"
        name="Consumption (kWh)"
        stroke="#B7F56A"
        strokeWidth={2.2}
        fill={`url(#${gradientId})`}
      />
    </AreaChart>
  </ResponsiveContainer>
);
