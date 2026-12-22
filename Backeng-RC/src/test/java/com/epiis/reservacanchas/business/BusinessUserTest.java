package com.epiis.reservacanchas.business;

import com.epiis.reservacanchas.dto.request.RequestUserLogin;
import com.epiis.reservacanchas.dto.request.RequestUserRegister;
import com.epiis.reservacanchas.dto.response.ResponseUserGet;
import com.epiis.reservacanchas.entity.EntityComplex;
import com.epiis.reservacanchas.entity.EntityUser;
import com.epiis.reservacanchas.repository.RepositoryComplex;
import com.epiis.reservacanchas.repository.RepositoryUser;
import com.epiis.reservacanchas.staticdata.EnumSubscriptionType;
import com.epiis.reservacanchas.staticdata.EnumUserRole;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class BusinessUserTest {

    @Mock
    private RepositoryUser repositoryUser;

    @Mock
    private RepositoryComplex repositoryComplex;

    @InjectMocks
    private BusinessUser businessUser;

    private EntityUser mockUser;
    private BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

    @BeforeEach
    void setUp() {
        mockUser = new EntityUser();
        mockUser.setIdUser("u-1");
        mockUser.setEmail("juan@gmail.com");
        mockUser.setName("Juan Perez");
        mockUser.setRole(EnumUserRole.CLIENT);
        mockUser.setSubscription(EnumSubscriptionType.FREE);
        mockUser.setBlocked(false);
        mockUser.setPassword(encoder.encode("password123"));
    }

    @Test
    void testRegister_Success_Client() {
        RequestUserRegister request = new RequestUserRegister();
        request.setEmail("nuevo@gmail.com");
        request.setName("Nuevo Usuario");
        request.setPassword("password123");
        request.setRole("client");

        when(repositoryUser.findByEmail("nuevo@gmail.com")).thenReturn(Optional.empty());
        when(repositoryUser.save(any(EntityUser.class))).thenReturn(mockUser);

        ResponseUserGet response = businessUser.register(request);

        assertNotNull(response);
        assertEquals("success", response.getType());
        verify(repositoryUser, times(1)).save(any(EntityUser.class));
    }

    @Test
    void testRegister_EmailAlreadyExists() {
        RequestUserRegister request = new RequestUserRegister();
        request.setEmail("juan@gmail.com");

        when(repositoryUser.findByEmail("juan@gmail.com")).thenReturn(Optional.of(mockUser));

        ResponseUserGet response = businessUser.register(request);

        assertNotNull(response);
        assertEquals("error", response.getType());
        assertTrue(response.getListMessage().get(0).contains("ya se encuentra registrado"));
        verify(repositoryUser, never()).save(any(EntityUser.class));
    }

    @Test
    void testLogin_Success() {
        RequestUserLogin request = new RequestUserLogin();
        request.setEmail("juan@gmail.com");
        request.setPassword("password123");

        when(repositoryUser.findByEmail("juan@gmail.com")).thenReturn(Optional.of(mockUser));

        ResponseUserGet response = businessUser.login(request);

        assertNotNull(response);
        assertEquals("success", response.getType());
        assertEquals("juan@gmail.com", response.getEmail());
    }

    @Test
    void testLogin_UserNotFound() {
        RequestUserLogin request = new RequestUserLogin();
        request.setEmail("noexiste@gmail.com");
        request.setPassword("password123");

        when(repositoryUser.findByEmail("noexiste@gmail.com")).thenReturn(Optional.empty());

        ResponseUserGet response = businessUser.login(request);

        assertNotNull(response);
        assertEquals("error", response.getType());
        assertTrue(response.getListMessage().get(0).contains("incorrectas"));
    }

    @Test
    void testLogin_WrongPassword() {
        RequestUserLogin request = new RequestUserLogin();
        request.setEmail("juan@gmail.com");
        request.setPassword("wrongpassword");

        when(repositoryUser.findByEmail("juan@gmail.com")).thenReturn(Optional.of(mockUser));

        ResponseUserGet response = businessUser.login(request);

        assertNotNull(response);
        assertEquals("error", response.getType());
        assertTrue(response.getListMessage().get(0).contains("incorrectas"));
    }

    @Test
    void testGetAll_ReturnsList() {
        when(repositoryUser.findAll()).thenReturn(Collections.singletonList(mockUser));

        List<Map<String, Object>> list = businessUser.getAll();

        assertNotNull(list);
        assertEquals(1, list.size());
        assertEquals("juan@gmail.com", list.get(0).get("email"));
    }

    @Test
    void testRegister_Success_OwnerWithComplex() {
        RequestUserRegister request = new RequestUserRegister();
        request.setEmail("owner@gmail.com");
        request.setName("Carlos Dueno");
        request.setPassword("Password123");
        request.setRole("owner");
        RequestUserRegister.ComplexData complexData = new RequestUserRegister.ComplexData();
        complexData.setName("Complejo Central");
        complexData.setAddress("Av. Principal 123");
        complexData.setDistrict("Lima");
        complexData.setPhone("987654321");
        request.setComplexData(complexData);

        when(repositoryUser.findByEmail("owner@gmail.com")).thenReturn(Optional.empty());
        when(repositoryUser.save(any(EntityUser.class))).thenAnswer(inv -> inv.getArgument(0));

        ResponseUserGet response = businessUser.register(request);

        assertEquals("success", response.getType());
        assertEquals("owner", response.getRole());
        assertNotNull(response.getComplexId());
        verify(repositoryComplex, times(1)).save(any(EntityComplex.class));
        verify(repositoryUser, times(1)).save(any(EntityUser.class));
    }

    @Test
    void testRegister_OwnerComplexSaveFails() {
        RequestUserRegister request = new RequestUserRegister();
        request.setEmail("owner2@gmail.com");
        request.setName("Carlos Dueno");
        request.setPassword("Password123");
        request.setRole("owner");
        RequestUserRegister.ComplexData complexData = new RequestUserRegister.ComplexData();
        complexData.setName("Complejo Error");
        request.setComplexData(complexData);

        when(repositoryUser.findByEmail("owner2@gmail.com")).thenReturn(Optional.empty());
        when(repositoryComplex.save(any(EntityComplex.class))).thenThrow(new RuntimeException("DB error"));

        ResponseUserGet response = businessUser.register(request);

        assertEquals("error", response.getType());
        assertTrue(response.getListMessage().get(0).contains("Error al crear el complejo"));
        verify(repositoryUser, never()).save(any(EntityUser.class));
    }

    @Test
    void testRegister_UserSaveFails() {
        RequestUserRegister request = new RequestUserRegister();
        request.setEmail("fail@gmail.com");
        request.setName("Usuario Error");
        request.setPassword("Password123");
        request.setRole("client");

        when(repositoryUser.findByEmail("fail@gmail.com")).thenReturn(Optional.empty());
        when(repositoryUser.save(any(EntityUser.class))).thenThrow(new RuntimeException("Save failed"));

        ResponseUserGet response = businessUser.register(request);

        assertEquals("error", response.getType());
        assertTrue(response.getListMessage().get(0).contains("Error al guardar usuario"));
    }

    @Test
    void testRegister_InvalidRole_UnexpectedException() {
        RequestUserRegister request = new RequestUserRegister();
        request.setEmail("badrole@gmail.com");
        request.setName("Bad Role");
        request.setPassword("Password123");
        request.setRole("invalid_role");

        when(repositoryUser.findByEmail("badrole@gmail.com")).thenReturn(Optional.empty());

        ResponseUserGet response = businessUser.register(request);

        assertEquals("error", response.getType());
        assertTrue(response.getListMessage().get(0).contains("Error inesperado"));
    }

    @Test
    void testLogin_BlockedUser() {
        mockUser.setBlocked(true);
        RequestUserLogin request = new RequestUserLogin();
        request.setEmail("juan@gmail.com");
        request.setPassword("password123");

        when(repositoryUser.findByEmail("juan@gmail.com")).thenReturn(Optional.of(mockUser));

        ResponseUserGet response = businessUser.login(request);

        assertEquals("error", response.getType());
        assertTrue(response.getListMessage().get(0).contains("bloqueado"));
    }

    @Test
    void testLogin_NullPassword() {
        mockUser.setPassword(null);
        RequestUserLogin request = new RequestUserLogin();
        request.setEmail("juan@gmail.com");
        request.setPassword("password123");

        when(repositoryUser.findByEmail("juan@gmail.com")).thenReturn(Optional.of(mockUser));

        ResponseUserGet response = businessUser.login(request);

        assertEquals("error", response.getType());
    }

    @Test
    void testSubscribeToPro_NotFound() {
        when(repositoryUser.findById("missing")).thenReturn(Optional.empty());

        ResponseUserGet response = businessUser.subscribeToPro("missing");

        assertEquals("error", response.getType());
    }

    @Test
    void testSubscribeToPro_ToggleAndExplicitPlans() {
        when(repositoryUser.findById("u-1")).thenReturn(Optional.of(mockUser));

        ResponseUserGet resToggleToPro = businessUser.subscribeToPro("u-1");
        assertEquals("success", resToggleToPro.getType());
        assertEquals("pro", resToggleToPro.getSubscription());

        ResponseUserGet resToggleToFree = businessUser.subscribeToPro("u-1", null);
        assertEquals("success", resToggleToFree.getType());
        assertEquals("free", resToggleToFree.getSubscription());

        ResponseUserGet resExplicitPro = businessUser.subscribeToPro("u-1", "pro");
        assertEquals("pro", resExplicitPro.getSubscription());

        ResponseUserGet resExplicitFree = businessUser.subscribeToPro("u-1", "free");
        assertEquals("free", resExplicitFree.getSubscription());
    }

    @Test
    void testToggleBlock_AllBranches() {
        when(repositoryUser.findById("missing")).thenReturn(Optional.empty());
        assertEquals("error", businessUser.toggleBlock("missing").getType());

        when(repositoryUser.findById("u-1")).thenReturn(Optional.of(mockUser));
        mockUser.setBlocked(false);
        ResponseUserGet r1 = businessUser.toggleBlock("u-1");
        assertEquals("success", r1.getType());
        assertTrue(r1.getBlocked());

        ResponseUserGet r2 = businessUser.toggleBlock("u-1");
        assertFalse(r2.getBlocked());

        mockUser.setBlocked(null);
        ResponseUserGet r3 = businessUser.toggleBlock("u-1");
        assertTrue(r3.getBlocked());
    }
}