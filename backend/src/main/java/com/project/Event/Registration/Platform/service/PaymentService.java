package com.project.Event.Registration.Platform.service;

import com.project.Event.Registration.Platform.dto.responseDto.PageResponse;
import com.project.Event.Registration.Platform.dto.responseDto.PaymentResponse;
import com.project.Event.Registration.Platform.mapper.PaymentMapper;
import com.project.Event.Registration.Platform.model.User;
import com.project.Event.Registration.Platform.repository.PaymentRepository;
import com.project.Event.Registration.Platform.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
@RequiredArgsConstructor
public class PaymentService {
    private final SecurityUtils securityUtils;
    private final PaymentRepository paymentRepository;
    private final PaymentMapper paymentMapper;

    @Transactional(readOnly = true)
    public PageResponse<PaymentResponse> getMyPayments(Pageable pageable) {
        User currentUser = securityUtils.getCurrentUser();
        Page<PaymentResponse> page = paymentRepository.findAllByUserId(currentUser.getId(), pageable).map(paymentMapper::toResponse);
        return PageResponse.from(page);
    }
}
