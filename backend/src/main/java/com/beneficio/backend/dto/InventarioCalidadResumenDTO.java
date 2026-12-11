package com.beneficio.backend.dto;

import java.util.List;

public record InventarioCalidadResumenDTO(
        String base,
        long totalEvaluados,
        List<InventarioCalidadItemDTO> items) {
}
