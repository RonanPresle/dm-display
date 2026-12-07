/** The app-wide Toast, bottom center just above the music bar. */
export function Toast({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <output className="absolute block bottom-4 left-1/2 z-60 max-w-140 -translate-x-1/2 rounded-md border border-accent bg-bg px-4 py-2.5 text-[13px] text-text shadow-md">
      {message}
    </output>
  );
}
