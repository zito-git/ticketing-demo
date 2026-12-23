package com.github.backend.repository;

import com.github.backend.entity.SeatEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface SeatRepository extends JpaRepository<SeatEntity, Long> {

    // 공연의 빈 좌석 중 번호가 가장 작은 좌석을 찾는다. 비어 있으면 매진이다.
    Optional<SeatEntity> findFirstByEventIdAndIsSoldFalseOrderBySeatNumberAsc(Long eventId);

    // 공연에서 판매된 좌석 수를 센다.
    long countByEventIdAndIsSoldTrue(Long eventId);
}
