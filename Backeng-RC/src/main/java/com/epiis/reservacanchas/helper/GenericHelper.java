package com.epiis.reservacanchas.helper;

import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;

public class GenericHelper {

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final DateTimeFormatter DATE_FORMATTER = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private GenericHelper() {
        // Utility class
    }

    public static String formatDate(LocalDateTime date) {
        if (date == null) return "";
        return DATE_FORMATTER.format(date);
    }

    public static String followCodeGeneration() {
        int year = LocalDate.now(ZoneId.systemDefault()).getYear();
        int randomNum = 1000 + RANDOM.nextInt(9000);
        return "RC-" + year + "-" + randomNum;
    }
}
