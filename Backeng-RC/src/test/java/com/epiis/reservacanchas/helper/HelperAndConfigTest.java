package com.epiis.reservacanchas.helper;

import com.epiis.reservacanchas.config.GlobalExceptionHandler;
import com.epiis.reservacanchas.dto.response.ResponseUserGet;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class HelperAndConfigTest {

    @Test
    void testGenericHelper() {
        assertEquals("", GenericHelper.formatDate(null));
        String formatted = GenericHelper.formatDate(LocalDateTime.now());
        assertNotNull(formatted);
        assertEquals(10, formatted.length());

        String code = GenericHelper.followCodeGeneration();
        assertNotNull(code);
        assertTrue(code.startsWith("RC-"));
    }

    @Test
    void testGlobalExceptionHandler() {
        GlobalExceptionHandler handler = new GlobalExceptionHandler();
        ResponseEntity<Map<String, Object>> response = handler.handleGenericException(new RuntimeException("boom"));

        assertEquals(HttpStatus.INTERNAL_SERVER_ERROR, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals("error", response.getBody().get("status"));
    }

    @Test
    void testResponseGenericMethods() {
        ResponseUserGet resp = new ResponseUserGet();
        resp.setType("custom");
        assertEquals("custom", resp.getType());

        resp.setListMessage(Collections.singletonList("msg"));
        assertEquals(1, resp.getListMessage().size());

        resp.success();
        assertEquals("success", resp.getType());

        resp.warning();
        assertEquals("warning", resp.getType());

        resp.error();
        assertEquals("error", resp.getType());

        resp.exception();
        assertEquals("exception", resp.getType());
    }
}
