package com.beneficio.backend.dto;

import java.time.LocalDateTime;

import com.beneficio.backend.model.CalidadCafe;

public record EvaluacionCalidadDTO(
        Long idEvaluacion,
        String etapa,
        CalidadCafe calificacion,
        LocalDateTime fechaHora,
        Long idUsuario,
        String usuario,
        String observaciones) {
}
