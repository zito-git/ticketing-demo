package com.github.backend.service;

import com.github.backend.repository.BookingRepository;
import com.github.backend.repository.SeatRepository;
import com.github.backend.repository.SeatResult;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;

@Service
@RequiredArgsConstructor
public class ExperimentService {

    private static final int USER_COUNT = 1000;

    private final EventService eventService;
    private final BookingService bookingService;
    private final SeatRepository seatRepository;
    private final BookingRepository bookingRepository;

    // 새 공연을 만들고 1,000명이 동시에 예매한 결과를 돌려준다.
    // 예매마다 트랜잭션이 따로 실행되어야 하므로 이 메서드에는 @Transactional을 붙이지 않는다.
    public ExperimentResult run(boolean useLock, int seatCount) throws InterruptedException {
        Long eventId = eventService.createEvent(useLock ? "락 적용" : "락 없음", seatCount);

        AtomicInteger successCount = new AtomicInteger();
        AtomicInteger soldOutCount = new AtomicInteger();
        AtomicInteger errorCount = new AtomicInteger();

        // 1,000명이 모두 준비될 때까지 기다렸다가 한꺼번에 출발시킨다.
        CountDownLatch ready = new CountDownLatch(USER_COUNT);
        CountDownLatch start = new CountDownLatch(1);
        long startedAt;

        try (ExecutorService users = Executors.newFixedThreadPool(USER_COUNT)) {
            for (int i = 1; i <= USER_COUNT; i++) {
                String username = "사용자" + i;
                users.submit(() -> {
                    ready.countDown();
                    try {
                        start.await();

                        boolean result = useLock
                                ? bookingService.bookWithLock(eventId, username)
                                : bookingService.bookWithoutLock(eventId, username);

                        if (result) {
                            successCount.incrementAndGet();
                        } else {
                            soldOutCount.incrementAndGet();
                        }
                    } catch (Exception e) {
                        errorCount.incrementAndGet();
                    }
                });
            }
            ready.await();
            startedAt = System.nanoTime();
            start.countDown();
        } // 여기서 1,000명의 요청이 모두 끝날 때까지 기다린다.
        long durationMs = (System.nanoTime() - startedAt) / 1_000_000;

        // 예매 기록이 판매된 좌석보다 많으면 그만큼 중복 판매된 것이다.
        long bookingCount = bookingRepository.countBySeatEventId(eventId);
        long soldSeatCount = seatRepository.countByEventIdAndIsSoldTrue(eventId);
        long duplicateCount = bookingCount - soldSeatCount;

        // 좌석마다 팔린 횟수를 번호순으로 가져온다.
        List<SeatResult> seats = seatRepository.findSeatResults(eventId);

        return new ExperimentResult(
                successCount.get(),
                soldOutCount.get(),
                errorCount.get(),
                duplicateCount,
                durationMs,
                seats
        );
    }
}
