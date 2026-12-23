package com.github.backend.controller;

import com.github.backend.service.ExperimentResult;
import com.github.backend.service.ExperimentService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.Set;

@RestController
@RequiredArgsConstructor
public class ExperimentController {

    // 너무 큰 숫자로 서버가 멈추지 않도록 정해 둔 좌석 수만 받는다.
    private static final Set<Integer> SEAT_COUNTS = Set.of(100, 1000);

    private final ExperimentService experimentService;

    // 1,000명의 동시 예매를 실행하고 결과를 돌려준다. 예: POST /experiments
    @PostMapping("/experiments")
    public ExperimentResult run(@RequestBody ExperimentRequest request) throws InterruptedException {
        if (!SEAT_COUNTS.contains(request.seatCount())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "좌석 수는 100개 또는 1,000개만 고를 수 있습니다.");
        }
        return experimentService.run(request.useLock(), request.seatCount());
    }
}
