package com.beneficio.backend.dto;

import java.math.BigDecimal;
import java.util.List;

public record InventarioVariedadResumenDTO(
        String base,
        long totalLotes,
        BigDecimal totalKilogramos,
        List<InventarioVariedadItemDTO> items) {
}
