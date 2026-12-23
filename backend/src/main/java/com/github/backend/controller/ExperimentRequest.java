package com.github.backend.controller;

// 실험 요청에 담겨 오는 내용이다. 예: {"useLock": true, "seatCount": 100}
public record ExperimentRequest(boolean useLock, int seatCount) {
}
