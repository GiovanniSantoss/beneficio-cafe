package com.beneficio.backend.dto;

import java.math.BigDecimal;

public record InventarioVariedadItemDTO(
        String variedad,
        String nombre,
        long numeroLotes,
        BigDecimal kilogramos,
        BigDecimal porcentaje) {
}
