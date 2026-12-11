package com.beneficio.backend.dto;

import java.math.BigDecimal;

public record InventarioCalidadItemDTO(
        String clasificacion,
        long cantidad,
        BigDecimal porcentaje) {
}
