package com.beneficio.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record InventarioCalidadDetalleDTO(
        Long idLote,
        String productor,
        String cafetal,
        String varianteCafe,
        String etapaActual,
        String etapaEvaluada,
        String clasificacion,
        LocalDateTime fechaEvaluacion,
        BigDecimal stockActual) {
}
