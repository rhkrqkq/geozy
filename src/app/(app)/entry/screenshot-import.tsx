"use client";

import { useRef, useState } from "react";
import { formatKRW } from "@/lib/format";
import { extractAmounts, matchAccounts, type AmountCandidate } from "@/lib/ocr-parse";

type Target = { id: number; name: string };
type Status = { kind: "idle" } | { kind: "working"; text: string } | { kind: "error"; text: string };

// 인식률을 높이려고 흑백 → (다크 모드 화면이면) 반전 → 글자/배경 이진화. 작은 이미지는 2배 확대
async function preprocess(file: File): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(file);
  const scale = bitmap.width < 1200 ? 2 : 1;
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width * scale;
  canvas.height = bitmap.height * scale;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const px = image.data;
  const count = px.length / 4;
  const gray = new Uint8Array(count);
  let sum = 0;
  for (let i = 0; i < count; i++) {
    gray[i] = 0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2];
    sum += gray[i];
  }
  if (sum / count < 110) for (let i = 0; i < count; i++) gray[i] = 255 - gray[i];

  // Otsu: 밝기 분포를 두 무리로 가장 잘 나누는 기준값
  const hist = new Array(256).fill(0);
  for (const g of gray) hist[g]++;
  let total = 0;
  for (let t = 0; t < 256; t++) total += t * hist[t];
  let wB = 0;
  let sumB = 0;
  let best = 0;
  let threshold = 128;
  for (let t = 0; t < 256; t++) {
    wB += hist[t];
    if (!wB || wB === count) continue;
    sumB += t * hist[t];
    const mB = sumB / wB;
    const mF = (total - sumB) / (count - wB);
    const between = wB * (count - wB) * (mB - mF) ** 2;
    if (between > best) {
      best = between;
      threshold = t;
    }
  }
  for (let i = 0; i < count; i++) {
    const v = gray[i] > threshold ? 255 : 0;
    px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = v;
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

export function ScreenshotImport({
  accounts,
  onApply,
}: {
  accounts: Target[];
  onApply: (amounts: Map<number, number>) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [candidates, setCandidates] = useState<AmountCandidate[]>([]);
  const [selection, setSelection] = useState<Record<string, string>>({});

  async function run(files: File[]) {
    if (files.length === 0) return;
    setStatus({ kind: "working", text: "인식 도구를 불러오는 중…" });
    try {
      const { createWorker } = await import("tesseract.js");
      let current = 0;
      const worker = await createWorker(["kor", "eng"], 1, {
        logger: (m) => {
          if (m.status === "recognizing text") {
            const prefix = files.length > 1 ? `${current + 1}/${files.length} ` : "";
            setStatus({ kind: "working", text: `${prefix}글자 인식 중… ${Math.round(m.progress * 100)}%` });
          }
        },
      });
      const found: AmountCandidate[] = [];
      for (const [i, file] of files.entries()) {
        current = i;
        const { data } = await worker.recognize(await preprocess(file));
        found.push(...extractAmounts(data.text).map((c) => ({ ...c, id: `${i}-${c.id}` })));
      }
      await worker.terminate();

      const all = [...candidates, ...found];
      const matched = matchAccounts(all, accounts);
      setCandidates(all);
      setSelection(Object.fromEntries(all.map((c) => [c.id, String(matched.get(c.id) ?? "")])));
      setStatus(
        found.length
          ? { kind: "idle" }
          : { kind: "error", text: "금액을 찾지 못했어요. 잔액이 잘 보이게 다시 캡처해 보세요." },
      );
    } catch {
      setStatus({ kind: "error", text: "인식에 실패했어요. 인터넷 연결을 확인하고 다시 시도해 주세요." });
    }
  }

  function apply() {
    const amounts = new Map<number, number>();
    for (const c of candidates) {
      const id = Number(selection[c.id]);
      if (id) amounts.set(id, c.amount);
    }
    onApply(amounts);
    setCandidates([]);
    setSelection({});
  }

  const chosen = Object.values(selection).filter(Boolean);
  const duplicated = chosen.length !== new Set(chosen).size;

  return (
    <div className="rounded-2xl bg-surface p-3">
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          run([...(e.target.files ?? [])]);
          e.target.value = "";
        }}
      />
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        disabled={status.kind === "working"}
        className="flex w-full items-center gap-3 rounded-xl px-1 py-1 text-left disabled:opacity-60"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
          className="size-9 shrink-0 rounded-lg bg-bg p-2 text-accent"
        >
          <path d="M4 7h3l2-3h6l2 3h3v12H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z" />
        </svg>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">스크린샷으로 입력</span>
          <span className="block text-xs text-muted">
            {status.kind === "working" ? status.text : "은행·증권 앱 화면을 올리면 금액을 찾아 채워요. 이미지는 기기 밖으로 나가지 않아요."}
          </span>
        </span>
      </button>

      {status.kind === "error" && <p className="mt-2 px-1 text-sm text-up">{status.text}</p>}

      {candidates.length > 0 && (
        <div className="mt-3 border-t border-border pt-3">
          <p className="mb-2 px-1 text-xs text-muted">찾은 금액마다 넣을 계좌를 확인하세요. 계좌명이 비슷하면 미리 골라 뒀어요.</p>
          <ul className="space-y-2">
            {candidates.map((c) => (
              <li key={c.id} className="flex items-center gap-2 rounded-xl bg-bg px-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="tabular text-sm font-semibold">{formatKRW(c.amount)}</p>
                  <p className="truncate text-xs text-muted">{c.hint}</p>
                </div>
                <select
                  aria-label={`${formatKRW(c.amount)}을 넣을 계좌`}
                  value={selection[c.id]}
                  onChange={(e) => setSelection((s) => ({ ...s, [c.id]: e.target.value }))}
                  className="max-w-36 rounded-lg border border-border bg-surface px-2 py-1.5 text-sm"
                >
                  <option value="">넣지 않음</option>
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </li>
            ))}
          </ul>
          {duplicated && <p className="mt-2 px-1 text-xs text-up">한 계좌에 금액을 두 개 이상 골랐어요. 마지막 것만 들어가요.</p>}
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => {
                setCandidates([]);
                setSelection({});
              }}
              className="px-3 py-2 text-sm text-muted"
            >
              취소
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="rounded-lg bg-bg px-3 py-2 text-sm"
            >
              한 장 더
            </button>
            <button
              type="button"
              onClick={apply}
              disabled={chosen.length === 0}
              className="ml-auto rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-on-accent disabled:opacity-50"
            >
              {chosen.length}개 채우기
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
