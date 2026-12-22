package com.project.Event.Registration.Platform.service;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class EmailService {
    private static final Logger log = LoggerFactory.getLogger(EmailService.class);
    private final JavaMailSender mailSender;

    @Value("${spring.mail.username}")
    private String fromEmail;

    @Value("${app.frontend.verify-url}")
    private String verifyUrl;

    @Value("${app.frontend.reset-password-url}")
    private String resetPasswordBaseUrl;

    @Async
    public void sendVerificationEmail(String toEmail, String username, String rawToken) {
        String verificationLink = verifyUrl + "?token=" + rawToken;

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setFrom(fromEmail.trim());
            helper.setTo(toEmail.trim());
            helper.setSubject("Verify your email address - Event Registration Platform");

            String htmlContent = """
                    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto;">
                        <h2>Welcome, %s!</h2>
                        <p>Please verify your email address to activate your account. This link expires in 30 minutes.</p>
                        <a href="%s" style="display: inline-block; padding: 12px 24px; background-color: #2563eb; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: bold;">
                            Verify Email Address
                        </a>
                        <p style="margin-top: 20px; font-size: 12px; color: #6b7280;">
                            If the button doesn't work, copy and paste this URL into your browser:<br/>%s
                        </p>
                    </div>
                    """.formatted(username, verificationLink, verificationLink);

            helper.setText(htmlContent, true);
            mailSender.send(message);
            log.info("Verification email sent to {}", toEmail);
        } catch (MessagingException e) {
            log.error("Failed to send verification email to {}: {}", toEmail, e.getMessage());
        }
    }

    @Async
    public void sendPasswordResetEmail(String toEmail, String userName, String rawToken) {
        String resetLink = resetPasswordBaseUrl + "?token=" + rawToken;

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setFrom(fromEmail.trim());
            helper.setTo(toEmail.trim());
            helper.setSubject("Reset your password - Event Registration Platform");

            String htmlContent = """
                    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto;">
                        <h2>Password Reset Request</h2>
                        <p>Hi %s, we received a request to reset your password. This link expires in 15 minutes.</p>
                        <a href="%s" style="display: inline-block; padding: 12px 24px; background-color: #dc2626; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: bold;">
                            Reset Password
                        </a>
                        <p style="margin-top: 20px; font-size: 12px; color: #6b7280;">
                            If you did not request a password reset, you can safely ignore this email.
                        </p>
                    </div>
                    """.formatted(userName, resetLink);

            helper.setText(htmlContent, true);
            mailSender.send(message);
            log.info("Password reset email dispatched to {}", toEmail);
        } catch (MessagingException e) {
            log.error("Failed to send password reset email to {}", toEmail, e);
        }
    }

}
