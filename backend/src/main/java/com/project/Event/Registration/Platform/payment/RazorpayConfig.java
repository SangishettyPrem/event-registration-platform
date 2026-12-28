package com.project.Event.Registration.Platform.payment;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
@EnableConfigurationProperties(RazorpayProperties.class)
public class RazorpayConfig {
    @Bean
    public RazorpayPaymentGateway paymentGateway(
            RazorpayProperties properties
    ) {
        return new RazorpayPaymentGateway(properties);
    }
}