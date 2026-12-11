package com.beneficio.backend.dto;

import java.time.LocalDateTime;

public record SesionDTO(
        Long idSesion,
        Long idUsuario,
        String username,
        String nombreCompleto,
        String rol,
        LocalDateTime fechaInicio,
        LocalDateTime ultimaActividad,
        String ip,
        String userAgent,
        boolean actual,
        LocalDateTime fechaCierre,
        String motivoCierre,
        String cerradaPor) {
}
