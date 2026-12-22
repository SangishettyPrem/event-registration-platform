package com.project.Event.Registration.Platform.config;

import com.project.Event.Registration.Platform.model.OrganizerApplicationStatus;
import org.springframework.core.convert.converter.Converter;
import org.springframework.stereotype.Component;

import java.util.Locale;

@Component
public class StringToApplicationStatusConverter implements Converter<String, OrganizerApplicationStatus> {
    @Override
    public OrganizerApplicationStatus convert(String source) {
        return OrganizerApplicationStatus.valueOf(source.trim().toUpperCase(Locale.ROOT));
    }
}
