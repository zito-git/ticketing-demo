package com.github.backend.controller;

import com.github.backend.service.BookingService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class BookingController {

    private final BookingService bookingService;

    // 예매 요청을 받는다. 예: POST /bookings
    @PostMapping("/bookings")
    public ResponseEntity<String> book(@RequestBody BookingRequest request) {
        Long id = request.eventId();
        String username = request.username();
        boolean result = bookingService.bookWithLock(id, username);
        if (!result) {
            return new ResponseEntity<>("매진", HttpStatus.CONFLICT);
        } else {
            return new ResponseEntity<>("예매 성공", HttpStatus.CREATED);
        }
    }
}
