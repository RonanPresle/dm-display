export const HOST = "127.0.0.1";
export const DEFAULT_PORT = 3001;

export function parsePort(raw: string | undefined): number {
  const trimmed = raw?.trim();
  if (!trimmed) return DEFAULT_PORT;
  return Number(trimmed);
}
