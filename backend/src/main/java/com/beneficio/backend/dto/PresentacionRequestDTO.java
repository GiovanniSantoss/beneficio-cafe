package com.beneficio.backend.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.NotNull;

public record PresentacionRequestDTO(
        @NotNull(message = "La presentación es obligatoria")
        Long idPresentacion,

        BigDecimal pesoKg) {
}
