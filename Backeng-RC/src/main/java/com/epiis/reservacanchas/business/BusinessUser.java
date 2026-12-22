package com.epiis.reservacanchas.business;

import com.epiis.reservacanchas.entity.EntityUser;
import com.epiis.reservacanchas.entity.EntityComplex;
import com.epiis.reservacanchas.repository.RepositoryUser;
import com.epiis.reservacanchas.repository.RepositoryComplex;
import com.epiis.reservacanchas.dto.request.RequestUserLogin;
import com.epiis.reservacanchas.dto.request.RequestUserRegister;
import com.epiis.reservacanchas.dto.response.ResponseUserGet;
import com.epiis.reservacanchas.staticdata.EnumUserRole;
import com.epiis.reservacanchas.staticdata.EnumSubscriptionType;
import com.epiis.reservacanchas.staticdata.EnumComplexStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@Service
public class BusinessUser {

    private final RepositoryUser repositoryUser;
    private final RepositoryComplex repositoryComplex;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    public BusinessUser(RepositoryUser repositoryUser, RepositoryComplex repositoryComplex) {
        this.repositoryUser = repositoryUser;
        this.repositoryComplex = repositoryComplex;
    }

    @Transactional
    public ResponseUserGet register(RequestUserRegister request) {
        ResponseUserGet response = new ResponseUserGet();
        try {
            Optional<EntityUser> existingUser = repositoryUser.findByEmail(request.getEmail());
            if (existingUser.isPresent()) {
                response.error();
                response.getListMessage().add("El correo electrónico ya se encuentra registrado.");
                return response;
            }

            LocalDateTime now = LocalDateTime.now(ZoneId.systemDefault());
            EntityUser user = new EntityUser();
            user.setIdUser(UUID.randomUUID().toString());
            user.setEmail(request.getEmail());
            user.setName(request.getName());
            user.setRole(EnumUserRole.valueOf(request.getRole().toUpperCase()));
            user.setSubscription(EnumSubscriptionType.FREE);
            user.setBlocked(false);
            user.setCreatedAt(now);
            user.setUpdatedAt(now);
            user.setPassword(passwordEncoder.encode(request.getPassword()));

            if (user.getRole() == EnumUserRole.OWNER && request.getComplexData() != null
                    && !createOwnerComplex(user, request.getComplexData(), now, response)) {
                return response;
            }

            EntityUser savedUser = saveUserEntity(user, response);
            if (savedUser == null) {
                return response;
            }

            populateUserResponse(response, savedUser);
            response.success();
            response.getListMessage().add("Usuario registrado exitosamente.");
            return response;
        } catch (Exception e) {
            response.error();
            response.getListMessage().add("Error inesperado al procesar el registro: " + e.getMessage());
            return response;
        }
    }

    private boolean createOwnerComplex(
            EntityUser user,
            RequestUserRegister.ComplexData complexData,
            LocalDateTime now,
            ResponseUserGet response
    ) {
        EntityComplex complex = new EntityComplex();
        complex.setIdComplex(UUID.randomUUID().toString());
        complex.setName(complexData.getName());
        complex.setAddress(complexData.getAddress());
        complex.setDistrict(complexData.getDistrict());
        complex.setPhone(complexData.getPhone());
        complex.setOwnerId(user.getIdUser());
        complex.setStatus(EnumComplexStatus.APPROVED);
        complex.setActive(true);
        complex.setRating(4.5);
        complex.setReviewsCount(0);
        complex.setPitchesCount(0);
        complex.setTimeRange("08:00 am - 10:00 pm");
        complex.setCreatedAt(now);
        complex.setUpdatedAt(now);

        try {
            repositoryComplex.save(complex);
            user.setComplexId(complex.getIdComplex());
            return true;
        } catch (Exception ex) {
            response.error();
            response.getListMessage().add("Error al crear el complejo asociado: " + ex.getMessage());
            return false;
        }
    }

    private EntityUser saveUserEntity(EntityUser user, ResponseUserGet response) {
        try {
            return repositoryUser.save(user);
        } catch (Exception ex) {
            response.error();
            response.getListMessage().add("Error al guardar usuario en la base de datos: " + ex.getMessage());
            return null;
        }
    }

    @Transactional(readOnly = true)
    public ResponseUserGet login(RequestUserLogin request) {
        ResponseUserGet response = new ResponseUserGet();
        Optional<EntityUser> optionalUser = repositoryUser.findByEmail(request.getEmail());

        if (optionalUser.isEmpty()) {
            response.error();
            response.getListMessage().add("Credenciales incorrectas o usuario no encontrado.");
            return response;
        }

        EntityUser user = optionalUser.get();
        if (Boolean.TRUE.equals(user.getBlocked())) {
            response.error();
            response.getListMessage().add("Este usuario ha sido bloqueado por el administrador.");
            return response;
        }

        if (user.getPassword() == null || !passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            response.error();
            response.getListMessage().add("Credenciales incorrectas o usuario no encontrado.");
            return response;
        }

        populateUserResponse(response, user);
        response.success();
        return response;
    }

    @Transactional
    public ResponseUserGet subscribeToPro(String userId) {
        return applySubscription(userId, null);
    }

    @Transactional
    public ResponseUserGet subscribeToPro(String userId, String requestedPlan) {
        return applySubscription(userId, requestedPlan);
    }

    private ResponseUserGet applySubscription(String userId, String requestedPlan) {
        ResponseUserGet response = new ResponseUserGet();
        Optional<EntityUser> optionalUser = repositoryUser.findById(userId);

        if (optionalUser.isEmpty()) {
            response.error();
            response.getListMessage().add("Usuario no encontrado.");
            return response;
        }

        EntityUser user = optionalUser.get();
        if (requestedPlan != null && requestedPlan.equalsIgnoreCase("free")) {
            user.setSubscription(EnumSubscriptionType.FREE);
        } else if (requestedPlan != null && requestedPlan.equalsIgnoreCase("pro")) {
            user.setSubscription(EnumSubscriptionType.PRO);
        } else {
            user.setSubscription(user.getSubscription() == EnumSubscriptionType.PRO
                    ? EnumSubscriptionType.FREE
                    : EnumSubscriptionType.PRO);
        }
        user.setUpdatedAt(LocalDateTime.now(ZoneId.systemDefault()));
        repositoryUser.save(user);

        populateUserResponse(response, user);
        response.success();
        response.getListMessage().add("Suscripción actualizada a " + user.getSubscription().name() + " exitosamente.");
        return response;
    }

    @Transactional
    public ResponseUserGet toggleBlock(String userId) {
        ResponseUserGet response = new ResponseUserGet();
        Optional<EntityUser> optionalUser = repositoryUser.findById(userId);

        if (optionalUser.isEmpty()) {
            response.error();
            response.getListMessage().add("Usuario no encontrado.");
            return response;
        }

        EntityUser user = optionalUser.get();
        boolean newBlockedState = user.getBlocked() == null || !user.getBlocked();
        user.setBlocked(newBlockedState);
        user.setUpdatedAt(LocalDateTime.now(ZoneId.systemDefault()));
        repositoryUser.save(user);

        populateUserResponse(response, user);
        response.success();
        response.getListMessage().add("Estado de bloqueo del usuario actualizado.");
        return response;
    }

    private void populateUserResponse(ResponseUserGet response, EntityUser user) {
        response.setId(user.getIdUser());
        response.setEmail(user.getEmail());
        response.setName(user.getName());
        response.setRole(user.getRole().name().toLowerCase());
        response.setSubscription(user.getSubscription().name().toLowerCase());
        response.setComplexId(user.getComplexId());
        response.setBlocked(user.getBlocked());
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getAll() {
        List<EntityUser> users = repositoryUser.findAll();
        List<Map<String, Object>> list = new ArrayList<>();
        for (EntityUser user : users) {
            Map<String, Object> map = new LinkedHashMap<>();
            map.put("id", user.getIdUser());
            map.put("email", user.getEmail());
            map.put("name", user.getName());
            map.put("role", user.getRole().name().toLowerCase());
            map.put("subscription", user.getSubscription().name().toLowerCase());
            map.put("complexId", user.getComplexId());
            map.put("blocked", user.getBlocked());
            list.add(map);
        }
        return list;
    }
}
