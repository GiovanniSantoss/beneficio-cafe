package com.beneficio.backend.dto;

import java.time.LocalDateTime;

import com.beneficio.backend.model.CalidadCafe;

public record CalidadEtapaDTO(
        String etapa,
        CalidadCafe calificacion,
        LocalDateTime fechaHora,
        String usuario,
        String observaciones) {
}
