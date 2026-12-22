package com.project.Event.Registration.Platform.mapper;

import com.project.Event.Registration.Platform.dto.responseDto.PaymentResponse;
import com.project.Event.Registration.Platform.model.Payment;
import org.springframework.stereotype.Component;

@Component
public class PaymentMapper {

    public PaymentResponse toResponse(Payment payment) {
        return new PaymentResponse(
                payment.getId(),
                payment.getRegistration().getId(),
                payment.getRegistration().getEvent().getId(),
                payment.getRegistration().getEvent().getTitle(),
                payment.getAmount(),
                payment.getCurrency(),
                payment.getProvider(),
                payment.getProviderOrderId(),
                payment.getProviderPaymentId(),
                payment.getStatus(),
                payment.getCreatedAt()
        );
    }
}