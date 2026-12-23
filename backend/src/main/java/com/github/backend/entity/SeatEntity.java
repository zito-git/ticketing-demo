package com.github.backend.entity;

import jakarta.persistence.*;
import lombok.Getter;

@Entity
@Table(name = "seats")
@Getter
public class SeatEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "event_id", nullable = false)
    private EventEntity event;

    @Column(name = "seat_number", nullable = false)
    private Integer seatNumber;

    @Column(name = "is_sold", nullable = false)
    private boolean isSold = false;

    protected SeatEntity() {
    }

    public SeatEntity(EventEntity event, Integer seatNumber) {
        this.event = event;
        this.seatNumber = seatNumber;
    }

    // 좌석을 판매됨으로 바꾼다.
    public void sell() {
        this.isSold = true;
    }
}
