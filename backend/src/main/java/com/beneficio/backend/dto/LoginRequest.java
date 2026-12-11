package com.beneficio.backend.dto;

public record LoginRequest(
        String username,
        String password,
        Boolean reemplazarSesion) {
}
