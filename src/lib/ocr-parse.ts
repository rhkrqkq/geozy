// 은행·증권 앱 스크린샷에서 인식한 글자로 금액 후보를 뽑고 계좌에 매칭

export type AmountCandidate = {
  id: string;
  amount: number;
  before: string; // 같은 줄에서 금액 앞 글자
  above: string; // 윗줄 두 개 (숫자 제외). 앱은 보통 계좌명 아래에 잔액을 보여줌
  hint: string; // 화면에 보여줄 짧은 설명 (같은 줄 앞 글자, 없으면 바로 윗줄)
  won: boolean; // 바로 뒤에 '원'이 붙어 있었는지
  // 수익·원금·이자처럼 잔액이 아닐 가능성이 큰 줄. 후보로는 보여주되 자동 매칭은 안 함
  secondary: boolean;
};

export type MatchTarget = { id: number; name: string };

// 숫자와 구분 기호 덩어리. 1,234,567 / 1.234.567(쉼표 오인식) / 10000,000(쉼표 누락) / 1234567
const AMOUNT = /(\d[\d,.]*\d)(?!\s*%)(\s*원)?/g;
const SECONDARY = /수익|손익|원금|이자|한도|매입|출금가능|수수료/;

const normalize = (s: string) => s.toLowerCase().replace(/[^0-9a-z가-힣]/g, "");

export function extractAmounts(text: string): AmountCandidate[] {
  const lines = text
    .replace(/(\d)[,.]{2,}(\d)/g, "$1,$2") // 4,567,.890 같은 오인식
    .replace(/(\d{1,3}) (\d{3}[,.]\d{3})/g, "$1,$2") // 쉼표가 공백으로 읽힌 3 215,400
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  const out: AmountCandidate[] = [];
  lines.forEach((line, i) => {
    for (const m of line.matchAll(AMOUNT)) {
      const raw = m[1];
      const before = line.slice(0, m.index);
      const after = line.slice(m.index! + m[0].length);
      // 계좌번호(110-123-456789), 날짜(2026.12.31), 시간 등은 제외
      if (/\d-$/.test(before) || /^-\d/.test(after) || /[:/]$/.test(before)) continue;
      // 구분 기호 뒤는 세 자리씩이어야 금액 (2026.12.31, 23.45 같은 날짜·소수 제외)
      const parts = raw.split(/[,.]/);
      if (parts.length > 1 ? parts.slice(1).some((p) => p.length !== 3) : raw.length < 4) continue;
      const amount = Number(raw.replace(/[,.]/g, ""));
      if (!Number.isSafeInteger(amount) || Math.abs(amount) < 1000) continue;
      const clean = (l = "") => l.replace(/[\d,.\-:%원·ㆍ]+/g, " ").replace(/\s+/g, " ").trim();
      const above = [clean(lines[i - 2]), clean(lines[i - 1])].join(" ");
      out.push({
        id: `${i}:${m.index}`,
        amount,
        before: before.trim(),
        above,
        hint: before.trim() || clean(lines[i - 1]),
        won: Boolean(m[2]),
        secondary: SECONDARY.test(before),
      });
    }
  });
  return out;
}

function longestCommon(a: string, b: string): number {
  let best = 0;
  const dp = new Array(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) {
    for (let j = b.length; j >= 1; j--) {
      dp[j] = a[i - 1] === b[j - 1] ? dp[j - 1] + 1 : 0;
      if (dp[j] > best) best = dp[j];
    }
  }
  return best;
}

// 계좌명과 라벨이 얼마나 겹치는지 0~1
export function nameScore(name: string, label: string): number {
  const n = normalize(name);
  const l = normalize(label);
  if (!n || !l) return 0;
  if (l.includes(n)) return 1;
  const common = longestCommon(n, l);
  return common >= 2 ? common / n.length : 0;
}

// 후보마다 가장 잘 맞는 계좌 하나, 계좌마다 후보 하나만 배정 (점수 높은 순)
export function matchAccounts(candidates: AmountCandidate[], accounts: MatchTarget[]): Map<string, number> {
  const pairs = candidates.flatMap((c) =>
    accounts.map((a) => ({
      c,
      a,
      // 같은 줄에 계좌명이 있으면 윗줄보다 우선
      score: Math.max(nameScore(a.name, c.before) + 0.1, nameScore(a.name, c.above)) + (c.won ? 0.05 : 0),
    })),
  );
  pairs.sort((x, y) => y.score - x.score);
  const result = new Map<string, number>();
  const used = new Set<number>();
  for (const { c, a, score } of pairs) {
    if (score < 0.5 || c.secondary || result.has(c.id) || used.has(a.id)) continue;
    result.set(c.id, a.id);
    used.add(a.id);
  }
  return result;
}
