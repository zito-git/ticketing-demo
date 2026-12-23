package com.github.backend.controller;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.greaterThan;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class ExperimentControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    @DisplayName("락을 걸고 실험하면 모든 좌석이 한 번씩만 팔린다")
    void runWithLock() throws Exception {
        requestExperiment(true, 100)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.successCount").value(100))
                .andExpect(jsonPath("$.soldOutCount").value(900))
                .andExpect(jsonPath("$.errorCount").value(0))
                .andExpect(jsonPath("$.duplicateCount").value(0))
                .andExpect(jsonPath("$.durationMs", greaterThan(0)))
                .andExpect(jsonPath("$.seats", hasSize(100)))
                .andExpect(jsonPath("$.seats[*].bookingCount", everyItem(is(1))));
    }

    @Test
    @DisplayName("락 없이 실험하면 중복 판매가 생긴다")
    void runWithoutLock() throws Exception {
        requestExperiment(false, 100)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.duplicateCount", greaterThan(0)))
                .andExpect(jsonPath("$.seats", hasSize(100)));
    }

    @Test
    @DisplayName("좌석이 1,000개이고 락을 걸면 1,000명이 모두 예매한다")
    void runWithLockAndThousandSeats() throws Exception {
        requestExperiment(true, 1000)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.successCount").value(1000))
                .andExpect(jsonPath("$.soldOutCount").value(0))
                .andExpect(jsonPath("$.errorCount").value(0))
                .andExpect(jsonPath("$.duplicateCount").value(0))
                .andExpect(jsonPath("$.seats", hasSize(1000)));
    }

    @Test
    @DisplayName("정해 둔 좌석 수가 아니면 400으로 거절한다")
    void rejectsOtherSeatCount() throws Exception {
        requestExperiment(true, 500)
                .andExpect(status().isBadRequest());
    }

    private ResultActions requestExperiment(boolean useLock, int seatCount) throws Exception {
        return mockMvc.perform(post("/experiments")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"useLock\": %b, \"seatCount\": %d}".formatted(useLock, seatCount)));
    }
}
