package com.project.Event.Registration.Platform.exception;

import org.springframework.http.HttpStatus;

public final class ExceptionUtils {

    private ExceptionUtils() {
    } // Prevent instantiation

    public static void badRequest(String message, String errorCode) {
        throw new ApiException(HttpStatus.BAD_REQUEST, message, errorCode);
    }

    public static void notFound(String message, String errorCode) {
        throw new ApiException(HttpStatus.NOT_FOUND, message, errorCode);
    }

    public static void forbidden(String message, String errorCode) {
        throw new ApiException(HttpStatus.FORBIDDEN, message, errorCode);
    }

    public static void unauthorized(String message, String errorCode) {
        throw new ApiException(HttpStatus.UNAUTHORIZED, message, errorCode);
    }

    public static void conflict(String message, String errorCode) {
        throw new ApiException(HttpStatus.CONFLICT, message, errorCode);
    }

    public static void tooManyRequests(String message, String errorCode) {
        throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, message, errorCode);
    }
}
