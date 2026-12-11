package com.beneficio.backend.dto;

import java.math.BigDecimal;
import java.util.List;

import com.beneficio.backend.model.CalidadCafe;
import com.beneficio.backend.model.VarianteCafe;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

public record VentaRequestDTO(
        @NotNull(message = "El comprador es obligatorio")
        Long idComprador,

        Long idLote,

        @NotNull(message = "La presentación es obligatoria")
        Long idPresentacion,

        @NotNull(message = "Las unidades son obligatorias")
        @DecimalMin(value = "0.01", message = "Las unidades deben ser mayores a 0")
        BigDecimal unidades,

        VarianteCafe varianteCafe,

        CalidadCafe calidad,

        @Valid
        List<VentaLoteRequestDTO> lotes) {
}
