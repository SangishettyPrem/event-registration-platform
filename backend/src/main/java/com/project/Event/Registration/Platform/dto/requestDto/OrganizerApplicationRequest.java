package com.project.Event.Registration.Platform.dto.requestDto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record OrganizerApplicationRequest(
        @NotBlank(message = "Organization name is required")
        @Size(min = 2, max = 255, message = "Organization name must be between 2 and 255 characters")
        String organizationName,

        @NotBlank(message = "Description is required")
        String description,

        @NotBlank(message = "Mobile number is required")
        @Size(min = 10, max = 10, message = "Mobile number must be exactly 10 digits")
        String mobileNumber,
        String websiteUrl
) {
    public OrganizerApplicationRequest {
        if (organizationName != null)
            organizationName = organizationName.trim();
        if (description != null)
            description = description.trim();
        if (mobileNumber != null)
            mobileNumber = mobileNumber.trim();
        if (websiteUrl != null)
            websiteUrl = websiteUrl.trim();
    }
}
