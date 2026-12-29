export function AuthField(props: React.ComponentProps<"input">) {
  return (
    <input
      required
      className="w-full rounded-xl border border-border bg-surface px-4 py-3 outline-none focus:border-accent"
      {...props}
    />
  );
}
