package com.epiis.reservacanchas.controller;

import com.epiis.reservacanchas.business.*;
import com.epiis.reservacanchas.dto.request.*;
import com.epiis.reservacanchas.dto.response.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.BeanPropertyBindingResult;
import org.springframework.validation.BindingResult;
import org.springframework.validation.ObjectError;

import java.util.Collections;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ControllersTest {

    @Mock private BusinessUser businessUser;
    @Mock private BusinessBooking businessBooking;
    @Mock private BusinessPitch businessPitch;
    @Mock private BusinessComplex businessComplex;
    @Mock private BusinessClosure businessClosure;
    @Mock private BusinessTransaction businessTransaction;

    private BindingResult validBinding(Object target) {
        return new BeanPropertyBindingResult(target, "req");
    }

    private BindingResult invalidBinding(Object target, String message) {
        BeanPropertyBindingResult br = new BeanPropertyBindingResult(target, "req");
        br.addError(new ObjectError("req", message));
        return br;
    }

    @Test
    void testUserController_AllEndpointsAndBranches() {
        UserController controller = new UserController(businessUser);

        // Register: validation error, business error, success
        RequestUserRegister regReq = new RequestUserRegister();
        assertEquals(HttpStatus.BAD_REQUEST, controller.actionRegister(regReq, invalidBinding(regReq, "err")).getStatusCode());

        ResponseUserGet errUser = new ResponseUserGet();
        errUser.error();
        when(businessUser.register(regReq)).thenReturn(errUser);
        assertEquals(HttpStatus.BAD_REQUEST, controller.actionRegister(regReq, validBinding(regReq)).getStatusCode());

        ResponseUserGet okUser = new ResponseUserGet();
        okUser.success();
        when(businessUser.register(regReq)).thenReturn(okUser);
        assertEquals(HttpStatus.OK, controller.actionRegister(regReq, validBinding(regReq)).getStatusCode());

        // Login: validation error, business error, success
        RequestUserLogin loginReq = new RequestUserLogin();
        assertEquals(HttpStatus.BAD_REQUEST, controller.actionLogin(loginReq, invalidBinding(loginReq, "err")).getStatusCode());

        when(businessUser.login(loginReq)).thenReturn(errUser);
        assertEquals(HttpStatus.BAD_REQUEST, controller.actionLogin(loginReq, validBinding(loginReq)).getStatusCode());

        when(businessUser.login(loginReq)).thenReturn(okUser);
        assertEquals(HttpStatus.OK, controller.actionLogin(loginReq, validBinding(loginReq)).getStatusCode());

        // Subscribe: validation error, business error, success
        RequestUserSubscribe subReq = new RequestUserSubscribe();
        subReq.setUserId("u-1");
        subReq.setSubscription("pro");
        assertEquals(HttpStatus.BAD_REQUEST, controller.actionSubscribe(subReq, invalidBinding(subReq, "err")).getStatusCode());

        when(businessUser.subscribeToPro("u-1", "pro")).thenReturn(errUser);
        assertEquals(HttpStatus.BAD_REQUEST, controller.actionSubscribe(subReq, validBinding(subReq)).getStatusCode());

        when(businessUser.subscribeToPro("u-1", "pro")).thenReturn(okUser);
        assertEquals(HttpStatus.OK, controller.actionSubscribe(subReq, validBinding(subReq)).getStatusCode());

        // Toggle block: validation error, business error, success
        RequestUserToggleBlock blockReq = new RequestUserToggleBlock();
        blockReq.setUserId("u-1");
        assertEquals(HttpStatus.BAD_REQUEST, controller.actionToggleBlock(blockReq, invalidBinding(blockReq, "err")).getStatusCode());

        when(businessUser.toggleBlock("u-1")).thenReturn(errUser);
        assertEquals(HttpStatus.BAD_REQUEST, controller.actionToggleBlock(blockReq, validBinding(blockReq)).getStatusCode());

        when(businessUser.toggleBlock("u-1")).thenReturn(okUser);
        assertEquals(HttpStatus.OK, controller.actionToggleBlock(blockReq, validBinding(blockReq)).getStatusCode());

        // GetAll
        when(businessUser.getAll()).thenReturn(Collections.emptyList());
        assertEquals(HttpStatus.OK, controller.actionGetAll().getStatusCode());
    }

    @Test
    void testBookingController_AllEndpointsAndBranches() {
        BookingController controller = new BookingController(businessBooking);

        when(businessBooking.getAll("a@b.com", "c-1")).thenReturn(Collections.emptyList());
        assertEquals(HttpStatus.OK, controller.actionGetAll("a@b.com", "c-1").getStatusCode());

        RequestBookingInsert insReq = new RequestBookingInsert();
        assertEquals(HttpStatus.BAD_REQUEST, controller.actionInsert(insReq, invalidBinding(insReq, "err")).getStatusCode());

        ResponseBookingGet okResp = new ResponseBookingGet();
        okResp.success();
        when(businessBooking.insert(insReq)).thenReturn(okResp);
        assertEquals(HttpStatus.OK, controller.actionInsert(insReq, validBinding(insReq)).getStatusCode());

        RequestBookingCancel cancelReq = new RequestBookingCancel();
        cancelReq.setBookingId("b-1");
        assertEquals(HttpStatus.BAD_REQUEST, controller.actionCancel(cancelReq, invalidBinding(cancelReq, "err")).getStatusCode());

        ResponseBookingGet errResp = new ResponseBookingGet();
        errResp.error();
        when(businessBooking.cancel(cancelReq)).thenReturn(errResp);
        assertEquals(HttpStatus.BAD_REQUEST, controller.actionCancel(cancelReq, validBinding(cancelReq)).getStatusCode());

        when(businessBooking.cancel(cancelReq)).thenReturn(okResp);
        assertEquals(HttpStatus.OK, controller.actionCancel(cancelReq, validBinding(cancelReq)).getStatusCode());

        assertEquals(HttpStatus.NO_CONTENT, controller.actionDelete("b-1").getStatusCode());
        verify(businessBooking, times(1)).delete("b-1");
    }

    @Test
    void testPitchController_AllEndpointsAndBranches() {
        PitchController controller = new PitchController(businessPitch);

        when(businessPitch.getAll("c-1")).thenReturn(Collections.emptyList());
        assertEquals(HttpStatus.OK, controller.actionGetAll("c-1").getStatusCode());

        ResponsePitchGet okResp = new ResponsePitchGet();
        okResp.success();
        ResponsePitchGet errResp = new ResponsePitchGet();
        errResp.error();

        RequestPitchInsert insReq = new RequestPitchInsert();
        assertEquals(HttpStatus.BAD_REQUEST, controller.actionInsert(insReq, invalidBinding(insReq, "err")).getStatusCode());
        when(businessPitch.insert(insReq)).thenReturn(errResp);
        assertEquals(HttpStatus.BAD_REQUEST, controller.actionInsert(insReq, validBinding(insReq)).getStatusCode());
        when(businessPitch.insert(insReq)).thenReturn(okResp);
        assertEquals(HttpStatus.OK, controller.actionInsert(insReq, validBinding(insReq)).getStatusCode());

        RequestPitchUpdate updReq = new RequestPitchUpdate();
        assertEquals(HttpStatus.BAD_REQUEST, controller.actionUpdate(updReq, invalidBinding(updReq, "err")).getStatusCode());
        when(businessPitch.update(updReq)).thenReturn(errResp);
        assertEquals(HttpStatus.BAD_REQUEST, controller.actionUpdate(updReq, validBinding(updReq)).getStatusCode());
        when(businessPitch.update(updReq)).thenReturn(okResp);
        assertEquals(HttpStatus.OK, controller.actionUpdate(updReq, validBinding(updReq)).getStatusCode());

        when(businessPitch.delete("p-1")).thenReturn(errResp);
        assertEquals(HttpStatus.BAD_REQUEST, controller.actionDelete("p-1").getStatusCode());
        when(businessPitch.delete("p-1")).thenReturn(okResp);
        assertEquals(HttpStatus.OK, controller.actionDelete("p-1").getStatusCode());
    }

    @Test
    void testComplexController_AllEndpointsAndBranches() {
        ComplexController controller = new ComplexController(businessComplex);

        when(businessComplex.getAll(false)).thenReturn(Collections.emptyList());
        when(businessComplex.getAll(true)).thenReturn(Collections.emptyList());
        assertEquals(HttpStatus.OK, controller.actionGetAll(false).getStatusCode());
        assertEquals(HttpStatus.OK, controller.actionGetApproved().getStatusCode());

        ResponseComplexGet okResp = new ResponseComplexGet();
        okResp.success();
        ResponseComplexGet errResp = new ResponseComplexGet();
        errResp.error();

        RequestComplexApprove appReq = new RequestComplexApprove();
        appReq.setComplexId("c-1");
        assertEquals(HttpStatus.BAD_REQUEST, controller.actionApprove(appReq, invalidBinding(appReq, "err")).getStatusCode());
        when(businessComplex.approve("c-1")).thenReturn(errResp);
        assertEquals(HttpStatus.BAD_REQUEST, controller.actionApprove(appReq, validBinding(appReq)).getStatusCode());
        when(businessComplex.approve("c-1")).thenReturn(okResp);
        assertEquals(HttpStatus.OK, controller.actionApprove(appReq, validBinding(appReq)).getStatusCode());

        RequestComplexUpdate updReq = new RequestComplexUpdate();
        assertEquals(HttpStatus.BAD_REQUEST, controller.actionUpdate(updReq, invalidBinding(updReq, "err")).getStatusCode());
        when(businessComplex.update(updReq)).thenReturn(errResp);
        assertEquals(HttpStatus.BAD_REQUEST, controller.actionUpdate(updReq, validBinding(updReq)).getStatusCode());
        when(businessComplex.update(updReq)).thenReturn(okResp);
        assertEquals(HttpStatus.OK, controller.actionUpdate(updReq, validBinding(updReq)).getStatusCode());
    }

    @Test
    void testClosureTransactionAndRootControllers() {
        ClosureController closureController = new ClosureController(businessClosure);
        when(businessClosure.getAll("c-1")).thenReturn(Collections.emptyList());
        assertEquals(HttpStatus.OK, closureController.actionGetAll("c-1").getStatusCode());

        RequestClosureInsert closureReq = new RequestClosureInsert();
        assertEquals(HttpStatus.BAD_REQUEST, closureController.actionInsert(closureReq, invalidBinding(closureReq, "err")).getStatusCode());
        ResponseClosureGet okClosure = new ResponseClosureGet();
        okClosure.success();
        when(businessClosure.insert(closureReq)).thenReturn(okClosure);
        assertEquals(HttpStatus.OK, closureController.actionInsert(closureReq, validBinding(closureReq)).getStatusCode());

        TransactionController txController = new TransactionController(businessTransaction);
        when(businessTransaction.getAll("c-1")).thenReturn(Collections.emptyList());
        assertEquals(HttpStatus.OK, txController.actionGetAll("c-1").getStatusCode());

        RequestTransactionInsert txReq = new RequestTransactionInsert();
        assertEquals(HttpStatus.BAD_REQUEST, txController.actionInsert(txReq, invalidBinding(txReq, "err")).getStatusCode());
        ResponseTransactionGet okTx = new ResponseTransactionGet();
        okTx.success();
        when(businessTransaction.insert(txReq)).thenReturn(okTx);
        assertEquals(HttpStatus.OK, txController.actionInsert(txReq, validBinding(txReq)).getStatusCode());

        RootController rootController = new RootController();
        ResponseEntity<String> health = rootController.health();
        assertEquals(HttpStatus.OK, health.getStatusCode());
        assertEquals("OK", health.getBody());
    }
}
