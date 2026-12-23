package com.github.backend.service;

import com.github.backend.entity.SeatEntity;
import com.github.backend.repository.SeatRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;

// @Transactional을 붙이면 테스트가 끝난 뒤 저장한 데이터가 취소된다.
@SpringBootTest
@Transactional
class EventServiceTest {

    @Autowired
    private EventService eventService;

    @Autowired
    private SeatRepository seatRepository;

    @Test
    @DisplayName("공연을 만들면 1번부터 100번까지 빈 좌석이 생긴다")
    void createsHundredEmptySeats() {
        Long eventId = eventService.createEvent("실험 1");

        List<SeatEntity> seats = findSeats(eventId);

        assertThat(seats)
                .extracting(SeatEntity::getSeatNumber)
                .containsExactlyElementsOf(IntStream.rangeClosed(1, 100).boxed().toList());
        assertThat(seats).noneMatch(SeatEntity::isSold);
    }

    @Test
    @DisplayName("다른 공연의 같은 번호 좌석은 ID가 다르다")
    void sameSeatNumberHasDifferentIdPerEvent() {
        Long firstEventId = eventService.createEvent("실험 1");
        Long secondEventId = eventService.createEvent("실험 2");

        List<SeatEntity> firstSeats = findSeats(firstEventId);
        List<SeatEntity> secondSeats = findSeats(secondEventId);

        assertThat(firstSeats).hasSize(100);
        assertThat(secondSeats).hasSize(100);

        SeatEntity firstSeven = firstSeats.get(6);
        SeatEntity secondSeven = secondSeats.get(6);
        assertThat(firstSeven.getSeatNumber()).isEqualTo(7);
        assertThat(secondSeven.getSeatNumber()).isEqualTo(7);
        assertThat(firstSeven.getId()).isNotEqualTo(secondSeven.getId());
    }

    private List<SeatEntity> findSeats(Long eventId) {
        return seatRepository.findAll().stream()
                .filter(seat -> seat.getEvent().getId().equals(eventId))
                .sorted(Comparator.comparing(SeatEntity::getSeatNumber))
                .toList();
    }
}
