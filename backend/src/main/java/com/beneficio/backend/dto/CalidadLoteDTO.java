package com.beneficio.backend.dto;

import java.util.List;

import com.beneficio.backend.model.CalidadCafe;

public record CalidadLoteDTO(
        Long idLote,
        Long idRecepcion,
        String etapaActual,
        String estadoCalidad,
        CalidadCafe calidadFinal,
        List<CalidadEtapaDTO> etapas) {
}
