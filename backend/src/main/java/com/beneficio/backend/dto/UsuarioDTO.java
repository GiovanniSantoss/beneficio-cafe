package com.beneficio.backend.dto;

import java.time.LocalDateTime;

import com.beneficio.backend.model.Usuario;
import com.beneficio.backend.security.Rol;

public record UsuarioDTO(
        Long idUsuario,
        String username,
        String nombre,
        String apellido,
        String rol,
        Boolean activo,
        LocalDateTime fechaCreacion,
        LocalDateTime fechaBaja,
        String motivoBaja) {

    public static UsuarioDTO desde(Usuario usuario) {

        return new UsuarioDTO(
                usuario.getIdUsuario(),
                usuario.getUsername(),
                usuario.getNombre(),
                usuario.getApellido(),
                Rol.normalizar(usuario.getRol()),
                usuario.getActivo(),
                usuario.getFechaCreacion(),
                usuario.getFechaBaja(),
                usuario.getMotivoBaja());
    }
}
