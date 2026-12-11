package com.beneficio.backend.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

public record VentaLoteRequestDTO(
        @NotNull(message = "El lote es obligatorio")
        Long idLote,

        @NotNull(message = "Los kilogramos son obligatorios")
        @DecimalMin(value = "0.01", message = "Los kilogramos deben ser mayores a 0")
        BigDecimal cantidadKg) {
}
