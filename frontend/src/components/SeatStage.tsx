"use client";

import { memo, useEffect, useMemo, useRef } from "react";
import {
  FLIGHT_MS,
  REGROUP_AT,
  REPLAY_MS,
  USER_COUNT,
  type Person,
  type Replay,
  type SeatCount,
} from "@/lib/experiment";

const COLORS = {
  ink: "#1a2154",
  sold: "#2f4dff",
  over: "#f5333f",
  failed: "#f2a100",
  late: "#bcc3d6",
};

type Props = { replay: Replay | null; waiting: boolean; seatCount: SeatCount };

export function SeatStage({ replay, waiting, seatCount }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const crowdRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const crowd = crowdRef.current;
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!root || !crowd || !canvas || !context) return;

    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let homes: Point[] = [];
    let seats: Point[] = [];
    let radius = 2;

    const measure = () => {
      const base = root.getBoundingClientRect();
      const ratio = Math.min(devicePixelRatio || 1, 2);
      canvas.width = base.width * ratio;
      canvas.height = base.height * ratio;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);

      const area = crowd.getBoundingClientRect();
      const columns = innerWidth >= 1024 || area.width > 480 ? 100 : 50;
      const step = area.width / columns;
      radius = step * 0.29;
      homes = Array.from({ length: USER_COUNT }, (_, i) => ({
        x: area.left - base.left + ((i % columns) + 0.5) * step,
        y: area.top - base.top + (Math.floor(i / columns) + 0.5) * step,
      }));
      crowd.style.height = `${(USER_COUNT / columns) * step}px`;

      seats = Array.from(root.querySelectorAll("[data-seat]"), (seat) => {
        const box = seat.getBoundingClientRect();
        return {
          x: box.left - base.left + box.width / 2,
          y: box.top - base.top + box.height / 2,
        };
      });
    };

    const draw = (now: number) => {
      context.clearRect(0, 0, canvas.width, canvas.height);
      const elapsed = replay ? now - replay.startedAt : 0;
      if (replay) {
        drawReplay(context, replay.people, homes, seats, radius, elapsed);
      } else {
        drawCrowd(context, homes, radius, waiting && !reduced ? now : 0);
      }
      const moving = replay ? elapsed < REPLAY_MS : waiting && !reduced;
      if (moving) frame = requestAnimationFrame(draw);
    };

    const restart = () => {
      cancelAnimationFrame(frame);
      measure();
      draw(performance.now());
    };
    const observer = new ResizeObserver(restart);
    observer.observe(root);
    restart();

    // 좌석이 칠해지는 시각을 점이 움직이는 시계에 맞춘다.
    if (replay && !reduced) {
      root.querySelectorAll("[data-ticket]").forEach((ticket) => {
        ticket.getAnimations().forEach((animation) => {
          animation.startTime = replay.startedAt;
        });
      });
    }

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [replay, waiting, seatCount]);

  return (
    <div
      ref={rootRef}
      className="relative mx-auto w-full lg:max-w-[calc((100dvh-150px)/1.27)]"
    >
      <svg
        viewBox="0 0 600 74"
        className="block w-full"
        role="img"
        aria-label="무대"
      >
        <path
          d="M40 6 H560 L588 44 Q300 92 12 44 Z"
          fill="var(--color-ink)"
        />
        <text
          x="300"
          y="42"
          textAnchor="middle"
          fill="#fff"
          fontSize="19"
          fontWeight="700"
        >
          무대
        </text>
      </svg>

      <SeatMap replay={replay} seatCount={seatCount} />

      <div ref={crowdRef} className="mx-auto mt-8 w-full sm:mt-10" />
      <canvas
        ref={canvasRef}
        aria-hidden
        className="pointer-events-none absolute inset-0 size-full"
      />
    </div>
  );
}

const SeatMap = memo(function SeatMap({
  replay,
  seatCount,
}: {
  replay: Replay | null;
  seatCount: SeatCount;
}) {
  // 1,000석은 좌석이 작아 번호를 적지 않고 색으로만 보여 준다.
  const small = seatCount === 1000;
  const columns = small ? 40 : 10;
  const half = columns / 2;
  const tickets = useMemo(() => {
    const bySeat: Person[][] = Array.from({ length: seatCount }, () => []);
    replay?.people.forEach((person) => {
      if (person.outcome === "booked") bySeat[person.seat].push(person);
    });
    bySeat.forEach((seat) => seat.sort((a, b) => a.nth - b.nth));
    return bySeat;
  }, [replay, seatCount]);

  return (
    <ol
      aria-label={`좌석 ${seatCount.toLocaleString("ko-KR")}개`}
      className={`mt-6 grid [--curve:-0.45px] sm:mt-8 sm:[--curve:-1px] ${
        small ? "gap-0.5 sm:gap-1" : "gap-x-1 gap-y-2 sm:gap-x-2 sm:gap-y-3"
      }`}
      style={{
        gridTemplateColumns: `repeat(${half}, 20fr) 11fr repeat(${half}, 20fr)`,
      }}
    >
      {tickets.map((sold, index) => {
        const column = index % columns;
        const fromCenter = ((column + 0.5) / half - 1) * 5;
        return (
          <li
            key={index}
            data-seat
            aria-label={`${index + 1}번, ${describe(sold.length)}`}
            className="relative aspect-square rounded-t-[42%] rounded-b-[20%] bg-empty text-[10px] font-semibold text-muted sm:text-xs"
            style={{
              gridColumn: column < half ? column + 1 : column + 2,
              transform: `translateY(calc(var(--curve) * ${fromCenter ** 2}))`,
            }}
          >
            {!small && (
              <span className="grid size-full place-items-center">
                {index + 1}
              </span>
            )}
            {sold.map((ticket) => (
              <Ticket key={`${replay?.id}-${ticket.nth}`} ticket={ticket} small={small} />
            ))}
          </li>
        );
      })}
    </ol>
  );
});

/** 팔린 횟수만큼 위로 쌓인다. 두 장째부터 빨간색이다. */
function Ticket({ ticket, small }: { ticket: Person; small: boolean }) {
  const again = ticket.nth > 0;
  return (
    <span
      data-ticket
      aria-hidden
      className={`absolute inset-0 grid animate-land place-items-center rounded-t-[42%] rounded-b-[20%] text-white ring-white ${small ? "ring-[0.5px]" : "ring-[1.5px]"} ${
        again ? "bg-over text-[11px] font-extrabold sm:text-sm" : "bg-sold"
      }`}
      style={{
        top: `${ticket.nth * -13}%`,
        bottom: `${ticket.nth * 13}%`,
        animationDelay: `${ticket.time + FLIGHT_MS - 60}ms`,
      }}
    >
      {!small && (again ? `${ticket.nth + 1}명` : ticket.seat + 1)}
    </span>
  );
}

function describe(count: number) {
  if (count === 0) return "빈자리";
  return count === 1 ? "한 번 팔림" : `${count}번 팔림`;
}

type Point = { x: number; y: number };

function dot(
  context: CanvasRenderingContext2D,
  { x, y }: Point,
  radius: number,
  color: string,
) {
  context.fillStyle = color;
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fill();
}

function drawCrowd(
  context: CanvasRenderingContext2D,
  homes: Point[],
  radius: number,
  now: number,
) {
  homes.forEach((home, i) => {
    const hop = now ? Math.abs(Math.sin(now / 130 + i * 1.7)) * radius * 1.6 : 0;
    dot(context, { x: home.x, y: home.y - hop }, radius, COLORS.ink);
  });
}

function drawReplay(
  context: CanvasRenderingContext2D,
  people: Person[],
  homes: Point[],
  seats: Point[],
  radius: number,
  elapsed: number,
) {
  const regroup = easeInOut(clamp((elapsed - REGROUP_AT) / 700));
  const errorCount = people.filter((p) => p.outcome === "error").length;
  let errorSlot = 0;
  let soldOutSlot = errorCount;

  people.forEach((person, i) => {
    const home = homes[i];
    if (!home) return;

    if (person.outcome === "booked") {
      const progress = clamp((elapsed - person.time) / FLIGHT_MS);
      if (progress >= 1) return;
      const seat = seats[person.seat];
      if (!seat) return;
      const t = easeInOut(progress);
      const bend = Math.sin(t * Math.PI) * (i % 2 ? 26 : -26);
      const position = {
        x: home.x + (seat.x - home.x) * t + bend,
        y: home.y + (seat.y - home.y) * t,
      };
      const color =
        progress === 0 ? COLORS.ink : person.nth > 0 ? COLORS.over : COLORS.sold;
      dot(context, position, radius * (1 + t * 0.8), color);
      return;
    }

    const isError = person.outcome === "error";
    const target = homes[isError ? errorSlot++ : soldOutSlot++];
    const position = {
      x: home.x + (target.x - home.x) * regroup,
      y: home.y + (target.y - home.y) * regroup,
    };
    const settled = elapsed >= person.time;
    const color = settled
      ? isError
        ? COLORS.failed
        : COLORS.late
      : COLORS.ink;
    const pop = settled ? 1 + 0.9 * (1 - clamp((elapsed - person.time) / 260)) : 1;
    dot(context, position, radius * pop, color);
  });
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
