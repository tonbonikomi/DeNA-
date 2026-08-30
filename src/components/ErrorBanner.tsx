export function ErrorBanner({ message }: { message: string }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="rounded-xl border border-danger/30 bg-danger-pale px-3 py-2 text-xs leading-relaxed text-danger"
    >
      {message}
    </p>
  );
}
