package com.beneficio.backend.controller;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.beneficio.backend.dto.LoginRequest;
import com.beneficio.backend.dto.LoginResponse;
import com.beneficio.backend.dto.UsuarioDTO;
import com.beneficio.backend.exception.ApiException;
import com.beneficio.backend.model.SesionUsuario;
import com.beneficio.backend.model.Usuario;
import com.beneficio.backend.repository.UsuarioRepository;
import com.beneficio.backend.security.Rol;
import com.beneficio.backend.security.SecurityUtils;
import com.beneficio.backend.security.TokenSesionService;
import com.beneficio.backend.security.UsuarioAutenticado;

import jakarta.servlet.http.HttpServletRequest;

@RestController
@RequestMapping("/auth")
public class AuthController {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final TokenSesionService tokenSesionService;

    public AuthController(
            UsuarioRepository usuarioRepository,
            PasswordEncoder passwordEncoder,
            TokenSesionService tokenSesionService) {

        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
        this.tokenSesionService = tokenSesionService;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(
            @RequestBody LoginRequest datos,
            HttpServletRequest request) {

        String username = datos.username() == null ? "" : datos.username().trim();
        String password = datos.password();

        if (username.isEmpty() || password == null || password.isEmpty()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("codigo", "CAMPOS_REQUERIDOS",
                            "mensaje", "Ingresa usuario y contraseña."));
        }

        Optional<Usuario> resultado =
                usuarioRepository.findByUsernameIgnoreCase(username);

        if (resultado.isEmpty()) {
            return credencialesInvalidas();
        }

        Usuario usuario = resultado.get();

        if (!Boolean.TRUE.equals(usuario.getActivo())
                || usuario.getFechaBaja() != null) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("codigo", "CUENTA_INACTIVA",
                            "mensaje", "La cuenta está desactivada o fue eliminada."));
        }

        if (!passwordEncoder.matches(password, usuario.getPassword())) {
            return credencialesInvalidas();
        }

        Optional<SesionUsuario> activa =
                tokenSesionService.sesionActiva(usuario.getIdUsuario());

        if (activa.isPresent()
                && !Boolean.TRUE.equals(datos.reemplazarSesion())) {

            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(respuestaSesionActiva(activa.get(), usuario));
        }

        if (activa.isPresent()) {
            tokenSesionService.cerrar(
                    activa.get(),
                    "REEMPLAZADA",
                    usuario.getIdUsuario());
        }

        TokenSesionService.SesionCreada creada = tokenSesionService.crear(
                usuario,
                obtenerIp(request),
                request.getHeader("User-Agent"));

        return ResponseEntity.ok(
                new LoginResponse(creada.token(), UsuarioDTO.desde(usuario)));
    }

    @GetMapping("/me")
    public UsuarioDTO me() {

        UsuarioAutenticado actual = SecurityUtils.actual();

        Usuario usuario = usuarioRepository.findById(actual.idUsuario())
                .filter(u -> Boolean.TRUE.equals(u.getActivo()))
                .filter(u -> u.getFechaBaja() == null)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.UNAUTHORIZED,
                        "NO_AUTENTICADO",
                        "Tu sesión terminó. Inicia sesión de nuevo."));

        return UsuarioDTO.desde(usuario);
    }

    /**
     * Chequeo periódico del cliente: confirma que la sesión sigue activa sin
     * renovar la última actividad. Una sesión cerrada por otro usuario deja de
     * validar y el cliente recibe 401.
     */
    @GetMapping("/estado")
    public ResponseEntity<Void> estado() {
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout() {

        UsuarioAutenticado actual = SecurityUtils.actual();

        tokenSesionService.cerrarPorId(
                actual.idSesion(),
                "LOGOUT",
                actual.idUsuario());

        return ResponseEntity.noContent().build();
    }

    private ResponseEntity<Map<String, Object>> credencialesInvalidas() {

        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(Map.of("codigo", "CREDENCIALES_INVALIDAS",
                        "mensaje", "Usuario o contraseña incorrectos."));
    }

    private Map<String, Object> respuestaSesionActiva(
            SesionUsuario sesion,
            Usuario usuario) {

        Map<String, Object> info = new LinkedHashMap<>();
        info.put("idSesion", sesion.getIdSesion());
        info.put("username", usuario.getUsername());
        info.put("nombre", usuario.getNombre());
        info.put("rol", Rol.normalizar(usuario.getRol()));
        info.put("fechaInicio", sesion.getFechaInicio());
        info.put("ultimaActividad", sesion.getUltimaActividad());
        info.put("ip", sesion.getIp());
        info.put("userAgent", sesion.getUserAgent());

        Map<String, Object> cuerpo = new LinkedHashMap<>();
        cuerpo.put("codigo", "SESION_ACTIVA");
        cuerpo.put("mensaje", "Esta cuenta ya tiene una sesión activa.");
        cuerpo.put("sesion", info);

        return cuerpo;
    }

    private String obtenerIp(HttpServletRequest request) {

        String reenviada = request.getHeader("X-Forwarded-For");

        if (reenviada != null && !reenviada.isBlank()) {
            return reenviada.split(",")[0].trim();
        }

        return request.getRemoteAddr();
    }
}
