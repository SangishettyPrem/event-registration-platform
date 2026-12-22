package com.project.Event.Registration.Platform.payment;

public record GatewayOrderResponse(String providerOrderId, String checkoutUrl) {
}