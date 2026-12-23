package com.github.backend.service;

import com.github.backend.repository.BookingRepository;
import com.github.backend.repository.SeatRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@Transactional
class BookingServiceTest {

    @Autowired
    private EventService eventService;

    @Autowired
    private BookingService bookingService;

    @Autowired
    private SeatRepository seatRepository;

    @Autowired
    private BookingRepository bookingRepository;

    @Test
    @DisplayName("한 명이 예매하면 판매된 좌석과 예매 기록이 하나씩 늘어난다")
    void bookingSellsOneSeat() {
        Long eventId = eventService.createEvent("실험");

        boolean success = bookingService.bookWithLock(eventId, "민수");

        assertThat(success).isTrue();
        assertThat(seatRepository.countByEventIdAndIsSoldTrue(eventId)).isEqualTo(1);
        assertThat(bookingRepository.countBySeatEventId(eventId)).isEqualTo(1);
    }

    @Test
    @DisplayName("1번이 팔리면 다음 빈 좌석은 2번이다")
    void nextEmptySeatIsTwo() {
        Long eventId = eventService.createEvent("실험");

        bookingService.bookWithLock(eventId, "민수");

        assertThat(seatRepository.findFirstByEventIdAndIsSoldFalseOrderBySeatNumberAsc(eventId))
                .hasValueSatisfying(seat -> assertThat(seat.getSeatNumber()).isEqualTo(2));
    }

    @Test
    @DisplayName("100자리가 모두 팔리면 101번째 사람은 매진이다")
    void soldOutAfterHundredBookings() {
        Long eventId = eventService.createEvent("실험");
        for (int i = 1; i <= 100; i++) {
            assertThat(bookingService.bookWithLock(eventId, "사용자" + i)).isTrue();
        }

        boolean success = bookingService.bookWithLock(eventId, "늦은 사람");

        assertThat(success).isFalse();
        assertThat(seatRepository.countByEventIdAndIsSoldTrue(eventId)).isEqualTo(100);
        assertThat(bookingRepository.countBySeatEventId(eventId)).isEqualTo(100);
    }
}
