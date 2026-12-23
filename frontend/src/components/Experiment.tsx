"use client";

import { useEffect, useRef, useState } from "react";
import { Comparison } from "@/components/Comparison";
import { SeatStage } from "@/components/SeatStage";
import {
  SEAT_COUNTS,
  formatSeconds,
  runExperiment,
  startReplay,
  tallyAt,
  type ExperimentResult,
  type Replay,
  type SeatCount,
  type Tally,
} from "@/lib/experiment";

export type Mode = "unlocked" | "locked";
export type Results = Partial<Record<Mode, ExperimentResult>>;

type Phase = "idle" | "waiting" | "replaying" | "failed";

const MODES: { value: Mode; label: string }[] = [
  { value: "unlocked", label: "락 없이" },
  { value: "locked", label: "락 걸고" },
];
const SEAT_OPTIONS = SEAT_COUNTS.map((value) => ({
  value,
  label: `${value.toLocaleString("ko-KR")}석`,
}));
const NOTHING: Tally = { booked: 0, duplicate: 0, soldOut: 0, error: 0 };

export function Experiment() {
  const [mode, setMode] = useState<Mode>("unlocked");
  const [seatCount, setSeatCount] = useState<SeatCount>(100);
  const [phase, setPhase] = useState<Phase>("idle");
  // 좌석 수마다 결과를 따로 간직해 서로 섞이지 않게 한다.
  const [allResults, setAllResults] = useState<Record<SeatCount, Results>>({
    100: {},
    1000: {},
  });
  const [allReplays, setAllReplays] = useState<
    Record<SeatCount, Partial<Record<Mode, Replay>>>
  >({ 100: {}, 1000: {} });
  const [tally, setTally] = useState<Tally>(NOTHING);
  const stageRef = useRef<HTMLDivElement>(null);
  const timer = useRef(0);

  useEffect(() => () => cancelAnimationFrame(timer.current), []);

  const busy = phase === "waiting" || phase === "replaying";
  const results = allResults[seatCount];
  const replay = phase === "waiting" ? null : (allReplays[seatCount][mode] ?? null);
  const result = busy ? undefined : results[mode];

  function select(nextMode: Mode, nextSeatCount: SeatCount) {
    setMode(nextMode);
    setSeatCount(nextSeatCount);
    setPhase("idle");
    const people = allReplays[nextSeatCount][nextMode]?.people;
    setTally(people ? tallyAt(people, Infinity) : NOTHING);
  }

  async function run(target: Mode) {
    if (busy) return;
    setMode(target);
    setPhase("waiting");
    setTally(NOTHING);
    showStage();
    try {
      const [next] = await Promise.all([
        runExperiment(target === "locked", seatCount),
        new Promise((resolve) => setTimeout(resolve, 900)),
      ]);
      const started = startReplay(next);
      setAllReplays((all) => ({
        ...all,
        [seatCount]: { ...all[seatCount], [target]: started },
      }));
      setPhase("replaying");

      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const follow = (now: number) => {
        const elapsed = reduced ? Infinity : now - started.startedAt;
        setTally(tallyAt(started.people, elapsed));
        if (elapsed < started.endsAt) {
          timer.current = requestAnimationFrame(follow);
          return;
        }
        setAllResults((all) => ({
          ...all,
          [seatCount]: { ...all[seatCount], [target]: next },
        }));
        setPhase("idle");
      };
      timer.current = requestAnimationFrame(follow);
    } catch {
      setPhase("failed");
    }
  }

  /** 좌석이 화면 밖에 있으면 보이는 곳으로 옮긴다. */
  function showStage() {
    const stage = stageRef.current;
    if (!stage) return;
    const { top, bottom } = stage.getBoundingClientRect();
    if (top < 0 || bottom > innerHeight) stage.scrollIntoView();
  }

  return (
    <>
      <section
        className="mx-auto grid max-w-7xl gap-x-16 px-5 pt-10 pb-20 sm:px-8 md:pt-14 lg:min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:grid-rows-[3fr_2fr] lg:py-8"
      >
        <div className="lg:self-end">
          <h1 className="text-[clamp(2.4rem,9.5vw,4rem)] leading-[1.12] font-extrabold tracking-[-0.045em] lg:text-[clamp(2.6rem,min(4.4vw,7.4dvh),4.25rem)]">
            좌석은 {seatCount.toLocaleString("ko-KR")}개,
            <br />
            예매는 1,000명이
            <br />
            동시에
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-muted sm:text-lg">
            점 하나가 한 사람입니다. 버튼을 누르면 서버에서 1,000명이 한꺼번에
            가장 앞번호의 빈자리를 예매하고, 화면은 그 결과를 천천히 재생합니다.
          </p>

          <div className="mt-8 flex flex-wrap gap-3 lg:mt-6">
            <Choice
              legend="좌석 수"
              name="seatCount"
              options={SEAT_OPTIONS}
              value={seatCount}
              disabled={busy}
              onChange={(next) => select(mode, next)}
            />
            <Choice
              legend="예매 방식"
              name="mode"
              options={MODES}
              value={mode}
              disabled={busy}
              onChange={(next) => select(next, seatCount)}
            />
          </div>

          <button
            type="button"
            onClick={() => run(mode)}
            aria-disabled={busy}
            className="mt-4 w-full rounded-2xl bg-sold px-8 py-4 text-lg font-bold text-white transition-[background-color,scale] duration-200 hover:bg-[#1f38d8] active:scale-[0.98] aria-disabled:cursor-progress aria-disabled:bg-ink sm:w-auto sm:min-w-80"
          >
            {busy ? "1,000명이 예매하는 중" : "1,000명 동시에 예매하기"}
          </button>

          {phase === "failed" && (
            <p role="alert" className="mt-4 max-w-md leading-relaxed text-over">
              서버에 연결하지 못했습니다. backend 폴더에서 ./gradlew bootRun을
              실행한 뒤 다시 눌러 주세요.
            </p>
          )}

        </div>

        <div
          ref={stageRef}
          className="scroll-mt-4 pt-10 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center lg:pt-0"
        >
          <SeatStage
            replay={replay}
            waiting={phase === "waiting"}
            seatCount={seatCount}
          />
        </div>

        <div className="lg:self-start">
          <dl className="mt-9 max-w-md lg:mt-6">
            <Count color="bg-sold" label="예매 성공" value={tally.booked} />
            <Count
              color="bg-over"
              label="그중 중복 판매"
              value={tally.duplicate}
              strong={tally.duplicate > 0}
            />
            <Count color="bg-failed" label="처리 오류" value={tally.error} />
            <Count color="bg-late" label="매진" value={tally.soldOut} />
            <div className="flex items-center py-1.5 lg:py-1">
              <dt className="text-muted">서버에서 걸린 시간</dt>
              <dd className="ml-auto text-2xl font-extrabold tabular-nums">
                {result ? (
                  formatSeconds(result.durationMs)
                ) : (
                  <span className="text-base font-semibold text-muted">
                    {busy ? "재는 중" : "실행 전"}
                  </span>
                )}
              </dd>
            </div>
          </dl>
          <p aria-live="polite" className="mt-4 min-h-14 max-w-md text-lg leading-snug font-bold">
            {result && verdict(result)}
          </p>
        </div>
      </section>

      <Comparison
        results={results}
        seatCount={seatCount}
        busy={busy}
        onRun={run}
      />
    </>
  );
}

function Choice<T extends string | number>({
  legend,
  name,
  options,
  value,
  disabled,
  onChange,
}: {
  legend: string;
  name: string;
  options: { value: T; label: string }[];
  value: T;
  disabled: boolean;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset disabled={disabled}>
      <legend className="sr-only">{legend}</legend>
      <div className="relative inline-grid grid-cols-2 rounded-full bg-empty p-1">
        <span
          aria-hidden
          className={`absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full bg-white transition-transform duration-300 ease-out ${
            value === options[1].value ? "translate-x-full" : ""
          }`}
        />
        {options.map((option) => (
          <label
            key={option.value}
            className="relative cursor-pointer rounded-full px-6 py-2.5 text-center font-bold text-muted transition-colors has-checked:text-ink has-focus-visible:outline-3 has-focus-visible:outline-sold has-disabled:cursor-default"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Count({
  color,
  label,
  value,
  strong = false,
}: {
  color: string;
  label: string;
  value: number;
  strong?: boolean;
}) {
  return (
    <div className="flex items-center gap-3 py-1.5 lg:py-1">
      <dt className="flex items-center gap-3 text-muted">
        <span aria-hidden className={`size-3 rounded-full ${color}`} />
        {label}
      </dt>
      <dd
        className={`ml-auto text-2xl font-extrabold tabular-nums transition-colors ${strong ? "text-over" : ""}`}
      >
        {value.toLocaleString("ko-KR")}
      </dd>
    </div>
  );
}

function verdict({
  successCount,
  duplicateCount,
  errorCount,
  seats,
}: ExperimentResult) {
  const total = seats.length.toLocaleString("ko-KR");
  const success = successCount.toLocaleString("ko-KR");
  const soldSeats = successCount - duplicateCount;
  if (duplicateCount === 0 && soldSeats === seats.length) {
    return `좌석 ${total}개를 정확히 ${success}명에게 팔았습니다.`;
  }
  const emptySeats = seats.length - soldSeats;
  if (emptySeats > 0) {
    return `예매가 끝났지만 좌석 ${emptySeats}개가 비어 있습니다. ${errorCount}명은 오류로 실패했고, ${duplicateCount}명은 이미 팔린 자리를 샀습니다.`;
  }
  return `좌석 ${total}개를 ${success}명에게 팔았습니다. ${duplicateCount}명은 이미 팔린 자리를 샀습니다.`;
}
