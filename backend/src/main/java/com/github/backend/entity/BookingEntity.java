package com.github.backend.entity;

import jakarta.persistence.*;
import lombok.Getter;

import java.time.LocalDateTime;

@Entity
@Table(name = "bookings")
@Getter
public class BookingEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "seat_id", nullable = false)
    private SeatEntity seat;

    @Column(nullable = false)
    private String username;

    @Column(name = "booked_at", nullable = false, updatable = false)
    private LocalDateTime bookedAt;

    protected BookingEntity() {
    }

    public BookingEntity(SeatEntity seat, String username) {
        this.seat = seat;
        this.username = username;
    }

    @PrePersist
    private void recordBookingTime() {
        this.bookedAt = LocalDateTime.now();
    }
}
