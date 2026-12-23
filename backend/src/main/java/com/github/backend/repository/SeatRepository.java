package com.github.backend.repository;

import com.github.backend.entity.SeatEntity;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;

import java.util.Optional;

public interface SeatRepository extends JpaRepository<SeatEntity, Long> {

    // 공연의 빈 좌석 중 번호가 가장 작은 좌석을 찾는다. 비어 있으면 매진이다.
    Optional<SeatEntity> findFirstByEventIdAndIsSoldFalseOrderBySeatNumberAsc(Long eventId);

    // 위와 같은 좌석을 찾으면서 잠근다. 다른 요청은 앞선 트랜잭션이 끝날 때까지 기다린다.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<SeatEntity> findFirstWithLockByEventIdAndIsSoldFalseOrderBySeatNumberAsc(Long eventId);

    // 공연에서 판매된 좌석 수를 센다.
    long countByEventIdAndIsSoldTrue(Long eventId);
}
