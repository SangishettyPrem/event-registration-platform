package com.project.Event.Registration.Platform.payment;

import com.project.Event.Registration.Platform.model.PaymentProvider;

import java.math.BigDecimal;

public interface PaymentGateway {
    PaymentProvider getProvider();

    GatewayOrderResponse createOrder(BigDecimal amount, String currency, Long registrationId);

    boolean verifyWebhookSignature(byte[] rawPayload, String signatureHeader);

    void refund(String providerPaymentId, BigDecimal amount);
}

