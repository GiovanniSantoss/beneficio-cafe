package com.beneficio.backend.dto;

import com.beneficio.backend.model.CalidadCafe;
import com.beneficio.backend.model.EtapaCalidad;

public record RegistrarCalidadRequest(
        EtapaCalidad etapa,
        CalidadCafe calificacion,
        Long idUsuario,
        String observaciones) {
}
