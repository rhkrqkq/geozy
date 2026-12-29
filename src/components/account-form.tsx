import { ACCOUNT_TYPES, type Account } from "@/db/schema";
import { ACCOUNT_TYPE_LABEL } from "@/lib/format";

export function AccountFields({ account }: { account?: Account }) {
  return (
    <>
      <input
        name="name"
        defaultValue={account?.name}
        placeholder="계좌 이름 (예: 토스 입출금)"
        required
        className="min-w-0 flex-1 rounded-lg border border-border bg-surface px-3 py-2 outline-none focus:border-accent"
      />
      <select
        name="type"
        defaultValue={account?.type ?? "cash"}
        className="rounded-lg border border-border bg-surface px-2 py-2"
      >
        {ACCOUNT_TYPES.map((t) => (
          <option key={t} value={t}>
            {ACCOUNT_TYPE_LABEL[t]}
          </option>
        ))}
      </select>
    </>
  );
}
