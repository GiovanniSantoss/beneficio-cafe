package com.beneficio.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.beneficio.backend.model.VarianteCafe;

public record RecepcionResumenDTO(
        Long idRecepcion,
        LocalDateTime fechaHora,
        BigDecimal pesoInicial,
        String estado,
        VarianteCafe varianteCafe) {
}
