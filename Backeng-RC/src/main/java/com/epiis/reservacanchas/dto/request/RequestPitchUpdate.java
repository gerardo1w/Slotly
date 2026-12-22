package com.epiis.reservacanchas.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RequestPitchUpdate extends BasePitchRequest {

    @NotBlank(message = "El campo \"id\" es requerido.")
    private String id;
}
