package com.github.backend.service;

import com.github.backend.entity.BookingEntity;
import com.github.backend.entity.SeatEntity;
import com.github.backend.repository.BookingRepository;
import com.github.backend.repository.SeatRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
@RequiredArgsConstructor
public class BookingService {

    private final SeatRepository seatRepository;
    private final BookingRepository bookingRepository;

    // 예매에 성공하면 true, 매진이면 false를 돌려준다. 아직 락은 사용하지 않는다.
    @Transactional
    public boolean book(Long eventId, String username) {
        // 1. 공연의 첫 빈 좌석을 찾는다.
        Optional<SeatEntity> emptySeat =
                seatRepository.findFirstByEventIdAndIsSoldFalseOrderBySeatNumberAsc(eventId);

        // TODO 1: 빈 좌석이 없으면 매진이므로 false를 돌려준다.
        if (emptySeat.isEmpty()) {
            return false;
        }

        // TODO 2: 찾은 좌석을 꺼내 판매됨으로 바꾼다.
        SeatEntity seat = emptySeat.get();
        seat.sell();

        // TODO 3: 예매 기록을 만들어 저장한다.
        BookingEntity booking = new BookingEntity(seat, username);
        bookingRepository.save(booking);


        return true;
    }
}
