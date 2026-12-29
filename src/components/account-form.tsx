import type { Account } from "@/db/schema";
import { ACCOUNT_TYPE_LABEL, ASSET_GROUPS } from "@/lib/format";

export function AccountFields({ account }: { account?: Account }) {
  return (
    <>
      <input
        name="name"
        defaultValue={account?.name}
        placeholder="계좌 이름 (예: 토스 입출금)"
        aria-label="계좌 이름"
        required
        className="min-w-0 flex-1 rounded-lg border border-border bg-surface px-3 py-2 outline-none focus:border-accent"
      />
      <select
        name="type"
        defaultValue={account?.type ?? "cash"}
        aria-label="계좌 유형"
        className="rounded-lg border border-border bg-surface px-2 py-2"
      >
        {ASSET_GROUPS.map((g) => (
          <optgroup key={g.key} label={g.label}>
            {g.types.map((t) => (
              <option key={t} value={t}>
                {ACCOUNT_TYPE_LABEL[t]}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </>
  );
}
