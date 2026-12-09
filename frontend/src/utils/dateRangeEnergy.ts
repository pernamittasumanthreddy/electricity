export type TelemetryWindow = '24h' | '7d' | '30d' | '90d';

export const TELEMETRY_WINDOW_LABELS: Record<TelemetryWindow, string> = {
  '24h': 'Last 24 Hours',
  '7d': 'Last 7 Days',
  '30d': 'Last 30 Days',
  '90d': 'Last 90 Days',
};
