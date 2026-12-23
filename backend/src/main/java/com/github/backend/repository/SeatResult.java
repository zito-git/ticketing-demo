package com.github.backend.repository;

// 좌석 번호와 그 좌석이 팔린 횟수다. 두 번 이상이면 중복 판매다.
public record SeatResult(Integer seatNumber, Long bookingCount) {
}
