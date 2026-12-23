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

    // 예매에 성공하면 true, 매진이면 false를 돌려준다.
    // 락은 트랜잭션이 끝날 때 풀리므로 확인부터 저장까지 한 명씩 처리된다.
    @Transactional
    public boolean book(Long eventId, String username) {
        // 1. 공연의 첫 빈 좌석을 잠그고 찾는다.
        Optional<SeatEntity> emptySeat =
                seatRepository.findFirstWithLockByEventIdAndIsSoldFalseOrderBySeatNumberAsc(eventId);

        // 2. 빈 좌석이 없으면 매진이다.
        if (emptySeat.isEmpty()) {
            return false;
        }

        // 3. 찾은 좌석을 판매됨으로 바꾼다.
        SeatEntity seat = emptySeat.get();
        seat.sell();

        // 4. 예매 기록을 저장한다.
        BookingEntity booking = new BookingEntity(seat, username);
        bookingRepository.save(booking);

        return true;
    }
}
