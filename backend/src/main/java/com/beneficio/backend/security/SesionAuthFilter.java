package com.beneficio.backend.security;

import java.io.IOException;
import java.util.List;
import java.util.Optional;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import com.beneficio.backend.model.SesionUsuario;
import com.beneficio.backend.model.Usuario;
import com.beneficio.backend.repository.UsuarioRepository;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * Lee el token Bearer, valida la sesión y coloca al usuario en el contexto de
 * Spring Security. No responde por sí mismo: si no hay token o es inválido, la
 * cadena de autorización decide si el endpoint requiere autenticación.
 */
public class SesionAuthFilter extends OncePerRequestFilter {

    private static final String PREFIJO = "Bearer ";

    private final TokenSesionService tokenSesionService;
    private final UsuarioRepository usuarioRepository;

    public SesionAuthFilter(
            TokenSesionService tokenSesionService,
            UsuarioRepository usuarioRepository) {

        this.tokenSesionService = tokenSesionService;
        this.usuarioRepository = usuarioRepository;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain)
            throws ServletException, IOException {

        if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
            filterChain.doFilter(request, response);
            return;
        }

        String cabecera = request.getHeader("Authorization");

        if (cabecera != null
                && cabecera.regionMatches(true, 0, PREFIJO, 0, PREFIJO.length())) {

            String token = cabecera.substring(PREFIJO.length()).trim();
            boolean chequeoPeriodico =
                    request.getRequestURI().endsWith("/auth/estado");
            Optional<SesionUsuario> sesion = chequeoPeriodico
                    ? tokenSesionService.validarSinActividad(token)
                    : tokenSesionService.validar(token);

            sesion.flatMap(s -> usuarioRepository.findById(s.getIdUsuario()))
                    .filter(usuario -> Boolean.TRUE.equals(usuario.getActivo()))
                    .ifPresent(usuario -> autenticar(usuario, sesion.get()));
        }

        filterChain.doFilter(request, response);
    }

    private void autenticar(Usuario usuario, SesionUsuario sesion) {

        String rol = Rol.normalizar(usuario.getRol());

        UsuarioAutenticado principal = new UsuarioAutenticado(
                sesion.getIdSesion(),
                usuario.getIdUsuario(),
                usuario.getUsername(),
                usuario.getNombre(),
                usuario.getApellido(),
                rol);

        UsernamePasswordAuthenticationToken autenticacion =
                new UsernamePasswordAuthenticationToken(
                        principal,
                        null,
                        List.of(new SimpleGrantedAuthority(Rol.autoridad(usuario.getRol()))));

        SecurityContextHolder.getContext().setAuthentication(autenticacion);
    }
}
