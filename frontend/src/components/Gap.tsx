"use client";

import { useState } from "react";

type Look = "rest" | "look" | "wait" | "buy" | "late";
type Moment = {
  minsu: [Look, string];
  younghee: [Look, string];
  /** 1번과 2번 좌석이 팔린 횟수 */
  sold: [number, number];
  locked?: boolean;
};

const UNLOCKED: Moment[] = [
  { minsu: ["rest", "예매 전"], younghee: ["rest", "예매 전"], sold: [0, 0] },
  {
    minsu: ["look", "1번 확인, 빈자리"],
    younghee: ["rest", "예매 전"],
    sold: [0, 0],
  },
  {
    minsu: ["look", "저장하기 전"],
    younghee: ["look", "1번 확인, 빈자리"],
    sold: [0, 0],
  },
  {
    minsu: ["buy", "1번 예매 성공"],
    younghee: ["look", "저장하기 전"],
    sold: [1, 0],
  },
  {
    minsu: ["buy", "1번 예매 성공"],
    younghee: ["late", "1번을 또 예매"],
    sold: [2, 0],
  },
];

const LOCKED: Moment[] = [
  { minsu: ["rest", "예매 전"], younghee: ["rest", "예매 전"], sold: [0, 0] },
  {
    minsu: ["look", "1번을 잠그고 확인"],
    younghee: ["rest", "예매 전"],
    sold: [0, 0],
    locked: true,
  },
  {
    minsu: ["look", "저장하기 전"],
    younghee: ["wait", "잠겨 있어 기다림"],
    sold: [0, 0],
    locked: true,
  },
  {
    minsu: ["buy", "1번 예매 성공"],
    younghee: ["look", "1번은 팔림, 2번 확인"],
    sold: [1, 0],
  },
  {
    minsu: ["buy", "1번 예매 성공"],
    younghee: ["buy", "2번 예매 성공"],
    sold: [1, 1],
  },
];

const LAST = UNLOCKED.length - 1;

export function Gap() {
  const [step, setStep] = useState(0);

  return (
    <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-28">
      <h2 className="max-w-3xl text-3xl leading-tight font-extrabold tracking-[-0.035em] sm:text-5xl">
        확인과 저장 사이에 빈틈이 있습니다
      </h2>
      <p className="mt-4 max-w-xl leading-relaxed text-muted sm:text-lg">
        손잡이를 끌어 시간을 움직여 보세요. 민수가 저장하기 전에 영희가 들어오면
        두 방식의 결과가 갈립니다.
      </p>

      <div className="mt-10 max-w-3xl">
        <input
          type="range"
          min={0}
          max={LAST}
          step={1}
          value={step}
          onChange={(event) => setStep(Number(event.target.value))}
          aria-label="시간"
          aria-valuetext={`${step}번째 순간. 락 없이: 민수 ${UNLOCKED[step].minsu[1]}, 영희 ${UNLOCKED[step].younghee[1]}. 락 걸고: 민수 ${LOCKED[step].minsu[1]}, 영희 ${LOCKED[step].younghee[1]}.`}
          className="h-11 w-full cursor-grab accent-sold active:cursor-grabbing"
        />
        <div className="flex justify-between text-sm font-semibold text-muted">
          <span>예매 전</span>
          <span>예매 끝</span>
        </div>
      </div>

      <div className="mt-10 grid gap-x-16 gap-y-14 md:grid-cols-2">
        <Scene title="락 없이" moment={UNLOCKED[step]} />
        <Scene title="락 걸고" moment={LOCKED[step]} />
      </div>
    </section>
  );
}

function Scene({ title, moment }: { title: string; moment: Moment }) {
  return (
    <div>
      <h3 className="text-xl font-bold sm:text-2xl">{title}</h3>
      <div className="mt-6 flex gap-4">
        <MiniSeat number={1} sold={moment.sold[0]} locked={moment.locked} />
        <MiniSeat number={2} sold={moment.sold[1]} />
      </div>
      <Person name="민수" state={moment.minsu} />
      <Person name="영희" state={moment.younghee} />
    </div>
  );
}

const LOOKS: Record<Look, string> = {
  rest: "bg-empty text-muted",
  look: "bg-[#dfe5ff] text-[#1f38d8]",
  wait: "bg-[#ffefc9] text-[#7a4f00]",
  buy: "bg-sold text-white",
  late: "bg-over text-white",
};

function Person({ name, state }: { name: string; state: [Look, string] }) {
  const [look, text] = state;
  return (
    <div className="mt-4 flex items-center gap-4">
      <span className="w-10 shrink-0 font-bold">{name}</span>
      <span
        className={`flex-1 rounded-xl px-4 py-3 font-semibold transition-colors duration-300 ${LOOKS[look]}`}
      >
        {text}
      </span>
    </div>
  );
}

function MiniSeat({
  number,
  sold,
  locked = false,
}: {
  number: number;
  sold: number;
  locked?: boolean;
}) {
  const shape = "absolute inset-0 rounded-t-[42%] rounded-b-[20%]";
  return (
    <div
      role="img"
      aria-label={`${number}번 좌석, ${sold === 0 ? "빈자리" : `${sold}번 팔림`}${locked ? ", 잠김" : ""}`}
      className="relative mt-3 size-20 sm:size-24"
    >
      <span
        className={`${shape} grid place-items-center bg-empty text-xl font-bold text-muted transition-shadow duration-300 ${
          locked ? "ring-4 ring-failed" : ""
        }`}
      >
        {number}
      </span>
      {[1, 2].map((nth) => (
        <span
          key={nth}
          aria-hidden
          className={`${shape} grid place-items-center text-xl font-extrabold text-white ring-2 ring-white transition-[scale,opacity] duration-300 ease-out ${
            nth === 1 ? "bg-sold" : "-translate-y-[13%] bg-over"
          } ${sold >= nth ? "scale-100 opacity-100" : "scale-50 opacity-0"}`}
        >
          {nth === 1 ? number : `${nth}명`}
        </span>
      ))}
      {locked && (
        <span
          aria-hidden
          className="absolute -top-2 -right-3 rounded-full bg-failed px-2.5 py-1 text-xs font-bold text-ink"
        >
          잠김
        </span>
      )}
    </div>
  );
}
