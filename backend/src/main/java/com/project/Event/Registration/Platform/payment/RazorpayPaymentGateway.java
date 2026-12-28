package com.project.Event.Registration.Platform.payment;

import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import tools.jackson.databind.JsonNode;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Base64;
import java.util.Map;

@RequiredArgsConstructor
public class RazorpayPaymentGateway {
    private final RazorpayProperties properties;
    private final RestClient restClient;

    public RazorpayPaymentGateway(RazorpayProperties properties) {
        this.properties = properties;

        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(properties.connectTimeoutSeconds()));
        factory.setReadTimeout(Duration.ofSeconds(properties.readTimeoutSeconds()));

        String basicAuth = Base64
                .getEncoder()
                .encodeToString((properties.keyId() + ":" + properties.keySecret())
                        .getBytes(StandardCharsets.UTF_8));

        this.restClient = RestClient
                .builder()
                .baseUrl(properties.baseUrl())
                .requestFactory(factory)
                .defaultHeader("Authorization", "Basic " + basicAuth)
                .defaultHeader("Content-Type", MediaType.APPLICATION_JSON_VALUE)
                .build();
    }

    @Transactional
    public CreatedOrder createOrder(Long registrationId, BigDecimal amountRupees, String currency) {
        long amountPaise = amountRupees
                .multiply(BigDecimal.valueOf(100))
                .setScale(0, RoundingMode.HALF_UP).longValueExact();

        Map<String, Object> body = Map.of(
                "amount", amountPaise,
                "currency", currency,
                "receipt", "reg_" + registrationId,
                "notes", Map.of("registrationId", String.valueOf(registrationId))
        );
        try {
            JsonNode res = restClient.post().uri("/orders").body(body).retrieve().body(JsonNode.class);

            if (res == null || res.path("id").isMissingNode()) {
                throw new IllegalStateException("Razorpay order creation returned empty response");
            }
            return new CreatedOrder(res.path("id").asString(),
                    res.path("amount").asLong(),
                    res.path("currency").asString(),
                    properties.keyId());
        } catch (RestClientResponseException ex) {
            throw new IllegalStateException("Razorpay order error (" + ex.getStatusCode() + "): " + ex.getResponseBodyAsString(), ex);
        }
    }

    @Transactional
    public void refundPayment(String providerPaymentId, BigDecimal amountRupees, String reason, String idempotencyKey) {
        long amountPaise = amountRupees.multiply(BigDecimal.valueOf(100))
                .setScale(0, RoundingMode.HALF_UP).longValueExact();

        Map<String, Object> body = Map.of(
                "amount", amountPaise,
                "receipt", idempotencyKey,
                "notes", Map.of("reason", reason == null ? "REGISTRATION_CANCELLED" : reason)
        );

        try {
            JsonNode res = restClient.post()
                    .uri("/payments/{paymentId}/refund", providerPaymentId)
                    .header("X-Refund-Idempotency", idempotencyKey)
                    .body(body)
                    .retrieve()
                    .body(JsonNode.class);
        } catch (RestClientResponseException ex) {
            throw new IllegalStateException("Razorpay refund error (" + ex.getStatusCode() + "): " + ex.getResponseBodyAsString(), ex);
        }
    }

    public record CreatedOrder(String providerOrderId, long amountPaise, String currency, String keyId) {
    }
}

