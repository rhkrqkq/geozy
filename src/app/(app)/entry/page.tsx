import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { getAccounts, getAllBalances, getRecordedDates } from "@/lib/queries";
import { hasPrincipal, today } from "@/lib/format";
import { getUserId } from "@/lib/session";
import { EntryForm, type EntryRow } from "./entry-form";
import { PageSkeleton } from "@/components/skeleton";

export default function EntryPage({ searchParams }: PageProps<"/entry">) {
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">잔액 입력</h1>
      <Suspense fallback={<PageSkeleton blocks={["h-12", "h-40", "h-24", "h-40"]} />}>
        <Entry searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Entry({ searchParams }: Pick<PageProps<"/entry">, "searchParams">) {
  await connection();
  const param = (await searchParams).date;
  const todayDate = today();
  const date = typeof param === "string" && /^\d{4}-\d{2}-\d{2}$/.test(param) ? param : todayDate;

  const userId = await getUserId();
  const [accounts, balances, dates] = await Promise.all([
    getAccounts(userId, { includeArchived: true }),
    getAllBalances(userId),
    getRecordedDates(userId),
  ]);

  const rows: EntryRow[] = accounts
    .map((a) => {
      const own = balances.filter((b) => b.accountId === a.id);
      const onDate = own.find((b) => b.date === date);
      const current = onDate?.amount ?? null;
      const earlier = own.filter((b) => b.date < date);
      const prev = earlier.at(-1);
      return {
        id: a.id,
        name: a.name,
        type: a.type,
        archived: a.archived,
        current,
        previous: prev ? { date: prev.date, amount: prev.amount } : null,
        principal: hasPrincipal(a.type)
          ? {
              current: onDate?.principal ?? null,
              previous: earlier.findLast((b) => b.principal !== null)?.principal ?? null,
            }
          : null,
      };
    })
    // 보관된 계좌는 그날 기록이 있을 때만 보여줌
    .filter((r) => !r.archived || r.current !== null);

  if (rows.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted">
        <Link href="/accounts" className="text-accent underline">
          계좌
        </Link>
        를 먼저 추가하세요.
      </p>
    );
  }

  return (
    <>
      {/* key: 날짜가 바뀌면 입력값 초기화 */}
      <EntryForm key={date} date={date} today={todayDate} rows={rows} />
      {dates.length > 0 && (
        <section>
          <h2 className="mb-2 text-sm font-semibold text-muted">최근 기록한 날짜</h2>
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
            {dates.map((d) => (
              <Link
                key={d}
                href={`/entry?date=${d}`}
                className={`tabular shrink-0 rounded-full px-3 py-1.5 text-sm ${
                  d === date ? "bg-accent text-on-accent" : "bg-surface text-muted"
                }`}
              >
                {d}
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
