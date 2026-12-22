package com.github.backend.entity;

import jakarta.persistence.*;
import lombok.Getter;

@Entity
@Table(name = "events")
@Getter
public class EventEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;


    protected EventEntity() {
    }

    public EventEntity(String name) {
        this.name = name;
    }
}
