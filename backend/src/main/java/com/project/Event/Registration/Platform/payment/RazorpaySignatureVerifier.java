package com.project.Event.Registration.Platform.payment;

import org.springframework.stereotype.Component;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;

@Component
public final class RazorpaySignatureVerifier {
    private static final String HMAC_SHA256 = "HmacSHA256";

    public static boolean verifyCheckoutSignature(
            String orderId,
            String paymentId,
            String providedSignature,
            String keySecret
    ) {
        String payload = orderId + "|" + paymentId;
        return verifyHmacHex(payload, providedSignature, keySecret);
    }

    public static boolean verifyWebhookSignature(
            String rawBody,
            String providedSignature,
            String webhookSecret
    ) {
        return verifyHmacHex(rawBody, providedSignature, webhookSecret);
    }

    private static boolean verifyHmacHex(String payload, String providedSignature, String secret) {
        if (payload == null || providedSignature == null || secret == null || secret.isBlank()) {
            return false;
        }
        try {
            Mac mac = Mac.getInstance(HMAC_SHA256);
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), HMAC_SHA256));
            byte[] computed = mac.doFinal(payload.getBytes(StandardCharsets.UTF_8));
            String expectedHex = HexFormat.of().formatHex(computed);

            byte[] a = expectedHex.toLowerCase().getBytes(StandardCharsets.UTF_8);
            byte[] b = providedSignature.trim().toLowerCase().getBytes(StandardCharsets.UTF_8);
            return MessageDigest.isEqual(a, b);
        } catch (Exception ex) {
            return false;
        }
    }
}