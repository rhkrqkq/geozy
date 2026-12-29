// 데이터가 오기 전 화면 자리를 잡아 두는 회색 블록
export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-2xl bg-surface ${className}`} />;
}

export function PageSkeleton({ blocks }: { blocks: string[] }) {
  return (
    <div className="space-y-4" role="status" aria-label="불러오는 중">
      {blocks.map((className, i) => (
        <Skeleton key={i} className={className} />
      ))}
    </div>
  );
}
