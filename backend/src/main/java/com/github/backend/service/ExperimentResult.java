package com.github.backend.service;

import com.github.backend.repository.SeatResult;

import java.util.List;

// 실험 결과다. 화면에 보여 줄 값을 모두 담는다.
public record ExperimentResult(
        int successCount,
        int soldOutCount,
        int errorCount,
        long duplicateCount,
        // 1,000명이 출발해 모두 끝날 때까지 걸린 시간(밀리초)이다.
        long durationMs,
        List<SeatResult> seats
) {
}
