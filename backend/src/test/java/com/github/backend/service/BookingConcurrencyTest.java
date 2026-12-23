package com.github.backend.service;

import com.github.backend.repository.BookingRepository;
import com.github.backend.repository.SeatRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.List;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;

// 스레드마다 트랜잭션이 따로 실행되므로 이 테스트에는 @Transactional을 붙이지 않는다.
// 그래서 결과가 DB에 남고, 실행할 때마다 새 공연을 만든다.
@SpringBootTest
class BookingConcurrencyTest {

    private static final int USER_COUNT = 1000;

    @Autowired
    private EventService eventService;

    @Autowired
    private BookingService bookingService;

    @Autowired
    private SeatRepository seatRepository;

    @Autowired
    private BookingRepository bookingRepository;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    @DisplayName("락 없이 1,000명이 동시에 예매하면 중복 판매가 생긴다")
    void bookWithoutLockAtTheSameTime() throws InterruptedException {
        long duplicateCount = runExperiment("락 없음", bookingService::bookWithoutLock);

        assertThat(duplicateCount).isPositive();
    }

    @Test
    @DisplayName("락을 걸고 1,000명이 동시에 예매하면 중복 판매가 없다")
    void bookWithLockAtTheSameTime() throws InterruptedException {
        long duplicateCount = runExperiment("락 적용", bookingService::bookWithLock);

        assertThat(duplicateCount).isZero();
    }

    // 예매 메서드를 바꿔 끼우며 같은 조건으로 실험하고 중복 판매 건수를 돌려준다.
    private long runExperiment(String name, BookingMethod bookingMethod) throws InterruptedException {
        Long eventId = eventService.createEvent(name);

        // 여러 스레드가 동시에 더해도 숫자가 틀리지 않는 카운터다.
        AtomicInteger successCount = new AtomicInteger();
        AtomicInteger soldOutCount = new AtomicInteger();
        AtomicInteger errorCount = new AtomicInteger();

        // 1,000명이 모두 준비될 때까지 기다렸다가 한꺼번에 출발시킨다.
        CountDownLatch ready = new CountDownLatch(USER_COUNT);
        CountDownLatch start = new CountDownLatch(1);

        try (ExecutorService users = Executors.newFixedThreadPool(USER_COUNT)) {
            for (int i = 1; i <= USER_COUNT; i++) {
                String username = "사용자" + i;
                users.submit(() -> {
                    ready.countDown();
                    try {
                        start.await();
                        boolean result = bookingMethod.book(eventId, username);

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
            start.countDown();
        } // 여기서 1,000명의 요청이 모두 끝날 때까지 기다린다.

        long bookingCount = bookingRepository.countBySeatEventId(eventId);
        long soldSeatCount = seatRepository.countByEventIdAndIsSoldTrue(eventId);

        // 예매 기록이 판매된 좌석보다 많으면 그만큼 중복 판매된 것이다.
        long duplicateCount = bookingCount - soldSeatCount;

        System.out.println("[결과] ===== " + name + " =====");
        System.out.println("[결과] 성공 " + successCount.get() + "건");
        System.out.println("[결과] 매진 " + soldOutCount.get() + "건");
        System.out.println("[결과] 처리 오류 " + errorCount.get() + "건");
        System.out.println("[결과] 예매 기록 " + bookingCount + "건, 판매된 좌석 " + soldSeatCount + "개");
        System.out.println("[결과] 중복 판매 " + duplicateCount + "건");
        printDuplicateSeats(eventId);

        assertThat(successCount.get() + soldOutCount.get() + errorCount.get()).isEqualTo(USER_COUNT);
        assertThat(bookingCount).isEqualTo(successCount.get());
        assertThat(soldSeatCount).isEqualTo(100);

        return duplicateCount;
    }

    private interface BookingMethod {
        boolean book(Long eventId, String username);
    }

    // 두 번 이상 팔린 좌석을 많이 팔린 순서로 다섯 개까지 보여 준다.
    private void printDuplicateSeats(Long eventId) {
        List<Map<String, Object>> seats = jdbcTemplate.queryForList("""
                SELECT s.id AS seat_id, s.seat_number, COUNT(*) AS booking_count
                FROM bookings b
                JOIN seats s ON b.seat_id = s.id
                WHERE s.event_id = ?
                GROUP BY s.id, s.seat_number
                HAVING COUNT(*) > 1
                ORDER BY booking_count DESC, s.seat_number
                LIMIT 5
                """, eventId);

        for (Map<String, Object> seat : seats) {
            System.out.println("[결과] 좌석 ID " + seat.get("seat_id") + " (" + seat.get("seat_number") + "번)에 예매 "
                    + seat.get("booking_count") + "건");
        }
    }
}
