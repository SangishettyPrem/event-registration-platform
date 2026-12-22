package com.project.Event.Registration.Platform.payment;

import com.project.Event.Registration.Platform.model.PaymentProvider;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.UUID;

@Slf4j
@Component
@ConditionalOnProperty(name = "app.payment.provider", havingValue = "MOCK", matchIfMissing = true)
public class MockPaymentGateway implements PaymentGateway {
    @Value("${app.payment.mock.webhook-secret}")
    private String webhookSecret;

    @Override
    public PaymentProvider getProvider() {
        return PaymentProvider.MOCK;
    }

    @Override
    public GatewayOrderResponse createOrder(BigDecimal amount, String currency, Long registrationId) {
        String orderId = "mock_ord_" + UUID.randomUUID().toString().replace("-", "").substring(0, 16);
        String checkoutUrl = "http://localhost:8080/mock-checkout/" + orderId;
        return new GatewayOrderResponse(orderId, checkoutUrl);
    }

    @Override
    public boolean verifyWebhookSignature(byte[] rawPayload, String signatureHeader) {
        if (signatureHeader == null || signatureHeader.isBlank() || webhookSecret == null || webhookSecret.isBlank()) {
            return false;
        }
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(webhookSecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] expected = mac.doFinal(rawPayload);
            byte[] provided = HexFormat.of().parseHex(signatureHeader);

            return MessageDigest.isEqual(expected, provided);
        } catch (Exception e) {
            return false;
        }
    }

    @Override
    public void refund(String providerPaymentId, BigDecimal amount) {
        log.info("Mock refund processed for providerPaymentId={}, amount={}", providerPaymentId, amount);
    }
}
