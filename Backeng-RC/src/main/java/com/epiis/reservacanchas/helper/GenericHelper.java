package com.epiis.reservacanchas.helper;

import java.security.SecureRandom;
import java.text.SimpleDateFormat;
import java.util.Date;

public class GenericHelper {

    private static final SecureRandom RANDOM = new SecureRandom();

    public static String formatDate(Date date) {
        if (date == null) return "";
        return new SimpleDateFormat("dd/MM/yyyy").format(date);
    }

    public static String followCodeGeneration() {
        SimpleDateFormat yearFormat = new SimpleDateFormat("yyyy");
        String year = yearFormat.format(new Date());
        int randomNum = 1000 + RANDOM.nextInt(9000);
        return "RC-" + year + "-" + randomNum;
    }
}
