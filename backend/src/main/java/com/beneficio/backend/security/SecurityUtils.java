package com.beneficio.backend.security;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import com.beneficio.backend.exception.ApiException;

public final class SecurityUtils {

    private SecurityUtils() {
    }

    public static UsuarioAutenticado actual() {

        Authentication autenticacion = SecurityContextHolder.getContext().getAuthentication();

        if (autenticacion == null
                || !(autenticacion.getPrincipal() instanceof UsuarioAutenticado usuario)) {

            throw new ApiException(
                    HttpStatus.UNAUTHORIZED,
                    "NO_AUTENTICADO",
                    "Inicia sesión para continuar.");
        }

        return usuario;
    }
}
