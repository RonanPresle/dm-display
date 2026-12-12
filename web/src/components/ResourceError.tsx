/** A resource load failure, shown inside the Pages that use the resource. */
export function ResourceError({ message }: { message: string }) {
  return (
    <p
      role="alert"
      className="rounded border border-red-500/40 bg-red-950/40 px-3 py-2 text-sm text-red-200"
    >
      {message}
    </p>
  );
}
