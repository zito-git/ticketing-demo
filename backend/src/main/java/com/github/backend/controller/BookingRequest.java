package com.github.backend.controller;

// 예매 요청에 담겨 오는 내용이다. 예: {"eventId": 1, "username": "민수"}
public record BookingRequest(Long eventId, String username) {
}
