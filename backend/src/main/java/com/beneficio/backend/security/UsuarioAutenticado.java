package com.beneficio.backend.security;

/**
 * Datos del usuario que viajan en el contexto de seguridad de la petición.
 */
public record UsuarioAutenticado(
        Long idSesion,
        Long idUsuario,
        String username,
        String nombre,
        String apellido,
        String rol) {
}
