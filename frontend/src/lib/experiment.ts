export const SEAT_COUNTS = [100, 1000] as const;
export type SeatCount = (typeof SEAT_COUNTS)[number];
export const USER_COUNT = 1000;

export type SeatResult = { seatNumber: number; bookingCount: number };

export type ExperimentResult = {
  successCount: number;
  soldOutCount: number;
  errorCount: number;
  duplicateCount: number;
  /** 1,000명이 출발해 모두 끝날 때까지 서버에서 걸린 시간 */
  durationMs: number;
  seats: SeatResult[];
};

export async function runExperiment(
  useLock: boolean,
  seatCount: SeatCount,
): Promise<ExperimentResult> {
  const response = await fetch("/api/experiments", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ useLock, seatCount }),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

/** 점 하나가 사람 한 명이다. time은 재생을 시작한 뒤 결과가 정해지는 시각(ms)이다. */
export type Person = {
  outcome: "booked" | "soldOut" | "error";
  time: number;
  /** 0부터 시작하는 좌석 위치. 예매한 사람에게만 있다. */
  seat: number;
  /** 같은 좌석을 몇 번째로 샀는지. 1 이상이면 중복 판매다. */
  nth: number;
};

export type Replay = { id: number; people: Person[]; startedAt: number };

export const FLIGHT_MS = 520;
const SELLING_MS = 3600;
export const REGROUP_AT = SELLING_MS + 1300;
export const REPLAY_MS = REGROUP_AT + 800;

/**
 * 서버가 돌려준 건수와 좌석별 판매 횟수를 사람 1,000명의 움직임으로 바꾼다.
 * 건수는 실제 결과이고, 누가 언제 움직이는지는 보기 좋게 늘려 정한 순서다.
 */
function buildPeople(result: ExperimentResult): Person[] {
  const people: Person[] = [];
  const soldSeats = result.seats.filter((seat) => seat.bookingCount > 0).length;

  result.seats.forEach(({ bookingCount }, seat) => {
    for (let nth = 0; nth < bookingCount; nth++) {
      const time =
        (seat / soldSeats) * SELLING_MS + nth * 110 + Math.random() * 60;
      people.push({ outcome: "booked", time, seat, nth });
    }
  });
  for (let i = 0; i < result.errorCount; i++) {
    const time = Math.random() * SELLING_MS;
    people.push({ outcome: "error", time, seat: -1, nth: 0 });
  }
  for (let i = 0; i < result.soldOutCount; i++) {
    const time = SELLING_MS + Math.random() * 900;
    people.push({ outcome: "soldOut", time, seat: -1, nth: 0 });
  }

  for (let i = people.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [people[i], people[j]] = [people[j], people[i]];
  }
  return people;
}

/** 지금부터 재생을 시작한다. */
export function startReplay(result: ExperimentResult): Replay {
  const startedAt = performance.now();
  return { id: startedAt, people: buildPeople(result), startedAt };
}

export function formatSeconds(ms: number) {
  return `${(ms / 1000).toFixed(2)}초`;
}

export type Tally = {
  booked: number;
  duplicate: number;
  soldOut: number;
  error: number;
};

export function tallyAt(people: Person[], elapsed: number): Tally {
  const tally: Tally = { booked: 0, duplicate: 0, soldOut: 0, error: 0 };
  for (const person of people) {
    if (person.outcome === "booked") {
      if (person.time + FLIGHT_MS > elapsed) continue;
      tally.booked++;
      if (person.nth > 0) tally.duplicate++;
    } else if (person.time <= elapsed) {
      tally[person.outcome]++;
    }
  }
  return tally;
}
