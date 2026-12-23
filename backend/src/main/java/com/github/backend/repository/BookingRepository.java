package com.github.backend.repository;

import com.github.backend.entity.BookingEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BookingRepository extends JpaRepository<BookingEntity, Long> {

    // 예매 -> 좌석 -> 공연 순서로 따라가 공연의 예매 건수를 센다.
    long countBySeatEventId(Long eventId);
}
