package com.beneficio.backend.dto;

public record UsuarioRequest(
        String username,
        String password,
        String nombre,
        String apellido,
        String rol) {
}
