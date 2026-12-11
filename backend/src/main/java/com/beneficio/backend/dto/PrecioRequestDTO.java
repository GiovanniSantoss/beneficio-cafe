package com.beneficio.backend.dto;

import java.math.BigDecimal;

import com.beneficio.backend.model.CalidadCafe;
import com.beneficio.backend.model.VarianteCafe;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

public record PrecioRequestDTO(
        @NotNull(message = "La variedad es obligatoria")
        VarianteCafe varianteCafe,

        @NotNull(message = "La calidad es obligatoria")
        CalidadCafe calidad,

        @NotNull(message = "El precio por kg es obligatorio")
        @DecimalMin(value = "0.0", message = "El precio por kg no puede ser negativo")
        BigDecimal precioKg) {
}
