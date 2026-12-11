package com.beneficio.backend.dto;

public record LoginResponse(String token, UsuarioDTO usuario) {
}
