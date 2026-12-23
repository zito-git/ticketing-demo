"use client";

import type { Mode, Results } from "@/components/Experiment";
import {
  USER_COUNT,
  formatSeconds,
  type ExperimentResult,
  type SeatCount,
} from "@/lib/experiment";

type Props = {
  results: Results;
  seatCount: SeatCount;
  busy: boolean;
  onRun: (mode: Mode) => void;
};

export function Comparison({ results, seatCount, busy, onRun }: Props) {
  return (
    <section className="bg-ink text-white">
      <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-28">
        <h2 className="text-3xl leading-tight font-extrabold tracking-[-0.035em] sm:text-5xl">
          같은 1,000명, 다른 결과
        </h2>
        <p className="mt-4 max-w-xl leading-relaxed text-white/70 sm:text-lg">
          좌석 {seatCount.toLocaleString("ko-KR")}개로 실행한 결과입니다. 막대
          하나가 1,000명입니다. 오른쪽 숫자는 서버에서 걸린
          시간이며, 서버를 켠 뒤 첫 실행은 준비 작업 때문에 더 오래 걸립니다.
        </p>
        <div className="mt-12 grid gap-14 sm:mt-16">
          <Row
            label="락 없이"
            result={results.unlocked}
            busy={busy}
            onRun={() => onRun("unlocked")}
          />
          <Row
            label="락 걸고"
            result={results.locked}
            busy={busy}
            onRun={() => onRun("locked")}
          />
        </div>
      </div>
    </section>
  );
}

function Row({
  label,
  result,
  busy,
  onRun,
}: {
  label: string;
  result?: ExperimentResult;
  busy: boolean;
  onRun: () => void;
}) {
  const parts = result
    ? [
        {
          name: "제대로 예매",
          count: result.successCount - result.duplicateCount,
          color: "bg-[#5d76ff]",
        },
        { name: "중복 판매", count: result.duplicateCount, color: "bg-over" },
        { name: "처리 오류", count: result.errorCount, color: "bg-failed" },
        { name: "매진", count: result.soldOutCount, color: "bg-late" },
      ]
    : [];

  return (
    <div>
      <div className="flex min-h-11 items-center justify-between gap-4">
        <h3 className="text-xl font-bold sm:text-2xl">{label}</h3>
        {result ? (
          <p className="text-xl font-extrabold tabular-nums sm:text-2xl">
            {formatSeconds(result.durationMs)}
          </p>
        ) : (
          <button
            type="button"
            onClick={onRun}
            aria-disabled={busy}
            className="rounded-full bg-white px-5 py-2.5 font-bold text-ink transition-[scale,opacity] active:scale-95 aria-disabled:opacity-50"
          >
            {label} 실행하기
          </button>
        )}
      </div>
      <div className="mt-4 flex h-14 overflow-hidden rounded-xl bg-white/10 sm:h-20">
        {parts.map(({ name, count, color }) => (
          <div
            key={name}
            className={`h-full transition-[width] duration-1000 ease-out starting:w-0 ${color}`}
            style={{ width: `${(count / USER_COUNT) * 100}%` }}
          />
        ))}
      </div>
      {result ? (
        <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
          {parts.map(({ name, count, color }) => (
            <div key={name} className="flex items-baseline gap-2.5">
              <span
                aria-hidden
                className={`size-2.5 shrink-0 rounded-full ${color}`}
              />
              <dt className="text-white/70">{name}</dt>
              <dd className="font-extrabold tabular-nums">
                {count.toLocaleString("ko-KR")}
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="mt-5 text-white/70">아직 실행하지 않았습니다.</p>
      )}
    </div>
  );
}
