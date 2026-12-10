export function escapeTelemetryCsv(val: string | number | null | undefined): string {
  const text = String(val ?? '');
  if (/[",\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}
