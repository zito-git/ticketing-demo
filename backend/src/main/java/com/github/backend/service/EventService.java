package com.github.backend.service;

import com.github.backend.entity.EventEntity;
import com.github.backend.entity.SeatEntity;
import com.github.backend.repository.EventRepository;
import com.github.backend.repository.SeatRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class EventService {

    private static final int DEFAULT_SEAT_COUNT = 100;

    private final EventRepository eventRepository;
    private final SeatRepository seatRepository;

    // 공연 하나와 빈 좌석 100개를 저장하고 공연 ID를 돌려준다.
    @Transactional
    public Long createEvent(String name) {
        return createEvent(name, DEFAULT_SEAT_COUNT);
    }

    // 좌석 수를 직접 정해 공연을 만든다.
    @Transactional
    public Long createEvent(String name, int seatCount) {
        // 1. 공연을 저장한다. 저장해야 공연 ID가 생긴다.
        EventEntity event = eventRepository.save(new EventEntity(name));

        // 2. 좌석을 담을 빈 목록을 준비한다.
        List<SeatEntity> seats = new ArrayList<>();

        for (int i = 1; i <= seatCount; i++) {
            SeatEntity s = new SeatEntity(event, i);
            seats.add(s);
        }

        // 3. 목록에 담긴 좌석을 모두 저장한다.
        seatRepository.saveAll(seats);

        return event.getId();
    }
}
