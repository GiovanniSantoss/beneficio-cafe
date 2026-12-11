package com.beneficio.backend.dto;

import java.math.BigDecimal;

public record VentaLoteDTO(
        Long idLote,
        String productor,
        String cafetal,
        String ubicacion,
        BigDecimal cantidadKg) {
}
