package com.beneficio.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record InventarioVariedadDetalleDTO(
        Long idLote,
        String productor,
        String cafetal,
        String varianteCafe,
        String nombreVariedad,
        String etapaActual,
        BigDecimal kilogramos,
        String estadoStock,
        LocalDateTime fechaActualizacion) {
}
