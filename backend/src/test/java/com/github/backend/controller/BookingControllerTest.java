package com.github.backend.controller;

import com.github.backend.repository.BookingRepository;
import com.github.backend.service.BookingService;
import com.github.backend.service.EventService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class BookingControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private EventService eventService;

    @Autowired
    private BookingService bookingService;

    @Autowired
    private BookingRepository bookingRepository;

    @Test
    @DisplayName("빈자리가 있으면 201과 예매 성공을 응답한다")
    void respondsCreatedWhenBooked() throws Exception {
        Long eventId = eventService.createEvent("실험");

        requestBooking(eventId)
                .andExpect(status().isCreated())
                .andExpect(content().string("예매 성공"));

        assertThat(bookingRepository.countBySeatEventId(eventId)).isEqualTo(1);
    }

    @Test
    @DisplayName("빈자리가 없으면 409와 매진을 응답한다")
    void respondsConflictWhenSoldOut() throws Exception {
        Long eventId = eventService.createEvent("실험");
        for (int i = 1; i <= 100; i++) {
            bookingService.bookWithLock(eventId, "사용자" + i);
        }

        requestBooking(eventId)
                .andExpect(status().isConflict())
                .andExpect(content().string("매진"));
    }

    private ResultActions requestBooking(Long eventId) throws Exception {
        return mockMvc.perform(post("/bookings")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"eventId\": %d, \"username\": \"민수\"}".formatted(eventId)));
    }
}
