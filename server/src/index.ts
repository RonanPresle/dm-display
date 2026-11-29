export const HOST = "127.0.0.1";
export const DEFAULT_PORT = 3001;

export function parsePort(raw: string | undefined): number {
  const trimmed = raw?.trim();
  if (!trimmed) return DEFAULT_PORT;
  if (!/^\d+$/.test(trimmed)) throw new Error(`Invalid PORT: ${raw}`);
  const port = Number(trimmed);
  if (port > 65535) throw new Error(`Invalid PORT: ${raw}`);
  return port;
}
