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

    // TODO 1: 아래 두 예매 메서드에 필요한 어노테이션을 붙인다.

    // 락 없이 예매한다. 중복 판매를 재현하는 1차 실험에 사용한다.
    @Transactional
    public boolean bookWithoutLock(Long eventId, String username) {
        // TODO 2: 락 없는 조회로 빈 좌석을 찾고, sellSeat에 넘긴 결과를 돌려준다.
        Optional<SeatEntity> seat = seatRepository.findFirstByEventIdAndIsSoldFalseOrderBySeatNumberAsc(eventId);
        return sellSeat(seat, username);
    }

    // 락을 걸고 예매한다. 확인부터 저장까지 한 명씩 처리된다.
    @Transactional
    public boolean bookWithLock(Long eventId, String username) {
        // TODO 3: 락을 거는 조회로 빈 좌석을 찾고, sellSeat에 넘긴 결과를 돌려준다.
        Optional<SeatEntity> seat = seatRepository.findFirstWithLockByEventIdAndIsSoldFalseOrderBySeatNumberAsc(eventId);
        return sellSeat(seat, username);
    }

    // 찾은 좌석을 판다. 예매에 성공하면 true, 매진이면 false를 돌려준다.
    private boolean sellSeat(Optional<SeatEntity> emptySeat, String username) {
        // 빈 좌석이 없으면 매진이다.
        if (emptySeat.isEmpty()) {
            return false;
        }

        // 찾은 좌석을 판매됨으로 바꾸고 예매 기록을 저장한다.
        SeatEntity seat = emptySeat.get();
        seat.sell();
        bookingRepository.save(new BookingEntity(seat, username));

        return true;
    }
}
