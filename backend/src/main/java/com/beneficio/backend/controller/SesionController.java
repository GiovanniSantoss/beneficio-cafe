package com.beneficio.backend.controller;

import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.beneficio.backend.dto.SesionDTO;
import com.beneficio.backend.exception.ApiException;
import com.beneficio.backend.model.SesionUsuario;
import com.beneficio.backend.model.Usuario;
import com.beneficio.backend.repository.SesionUsuarioRepository;
import com.beneficio.backend.repository.UsuarioRepository;
import com.beneficio.backend.security.Rol;
import com.beneficio.backend.security.SecurityUtils;
import com.beneficio.backend.security.TokenSesionService;
import com.beneficio.backend.security.UsuarioAutenticado;

@RestController
@RequestMapping("/sesiones")
public class SesionController {

    private final SesionUsuarioRepository sesionRepository;
    private final UsuarioRepository usuarioRepository;
    private final TokenSesionService tokenSesionService;

    public SesionController(
            SesionUsuarioRepository sesionRepository,
            UsuarioRepository usuarioRepository,
            TokenSesionService tokenSesionService) {

        this.sesionRepository = sesionRepository;
        this.usuarioRepository = usuarioRepository;
        this.tokenSesionService = tokenSesionService;
    }

    @GetMapping
    public List<SesionDTO> activas() {

        UsuarioAutenticado actual = SecurityUtils.actual();
        List<SesionUsuario> sesiones =
                sesionRepository.findByActivaTrueOrderByFechaInicioDesc();

        Map<Long, Usuario> usuarios = usuariosDe(sesiones);

        return sesiones.stream()
                .map(sesion -> aDTO(sesion, usuarios, actual))
                .toList();
    }

    @GetMapping("/historial")
    public List<SesionDTO> historial(
            @RequestParam(defaultValue = "100") int limite) {

        UsuarioAutenticado actual = SecurityUtils.actual();
        int tamano = Math.max(1, Math.min(limite, 500));

        List<SesionUsuario> sesiones =
                sesionRepository.historial(PageRequest.of(0, tamano));

        Map<Long, Usuario> usuarios = usuariosDe(sesiones);

        return sesiones.stream()
                .map(sesion -> aDTO(sesion, usuarios, actual))
                .toList();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> cerrar(@PathVariable Long id) {

        UsuarioAutenticado actual = SecurityUtils.actual();

        if (actual.idSesion().equals(id)) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "SESION_ACTUAL",
                    "No puedes cerrar tu propia sesión desde este panel. "
                            + "Usa Cerrar sesión.");
        }

        SesionUsuario sesion = sesionRepository.findById(id)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "SESION_NO_ENCONTRADA",
                        "Sesión no encontrada."));

        if (!Boolean.TRUE.equals(sesion.getActiva())) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "SESION_CERRADA",
                    "La sesión ya está cerrada.");
        }

        tokenSesionService.cerrar(sesion, "CIERRE_FORZADO", actual.idUsuario());

        return ResponseEntity.noContent().build();
    }

    private Map<Long, Usuario> usuariosDe(List<SesionUsuario> sesiones) {

        Set<Long> ids = new HashSet<>();

        for (SesionUsuario sesion : sesiones) {
            if (sesion.getIdUsuario() != null) {
                ids.add(sesion.getIdUsuario());
            }
            if (sesion.getCerradaPor() != null) {
                ids.add(sesion.getCerradaPor());
            }
        }

        Map<Long, Usuario> usuarios = new HashMap<>();

        if (!ids.isEmpty()) {
            usuarioRepository.findAllById(ids)
                    .forEach(usuario -> usuarios.put(usuario.getIdUsuario(), usuario));
        }

        return usuarios;
    }

    private SesionDTO aDTO(
            SesionUsuario sesion,
            Map<Long, Usuario> usuarios,
            UsuarioAutenticado actual) {

        Usuario usuario = usuarios.get(sesion.getIdUsuario());
        Usuario cerrador = sesion.getCerradaPor() == null
                ? null
                : usuarios.get(sesion.getCerradaPor());

        return new SesionDTO(
                sesion.getIdSesion(),
                sesion.getIdUsuario(),
                usuario == null ? null : usuario.getUsername(),
                usuario == null ? null : nombreCompleto(usuario),
                usuario == null ? null : Rol.normalizar(usuario.getRol()),
                sesion.getFechaInicio(),
                sesion.getUltimaActividad(),
                sesion.getIp(),
                sesion.getUserAgent(),
                actual.idSesion().equals(sesion.getIdSesion()),
                sesion.getFechaCierre(),
                sesion.getMotivoCierre(),
                cerrador == null ? null : cerrador.getUsername());
    }

    private String nombreCompleto(Usuario usuario) {

        String nombre = usuario.getNombre() == null ? "" : usuario.getNombre().trim();
        String apellido = usuario.getApellido() == null ? "" : usuario.getApellido().trim();
        String completo = (nombre + " " + apellido).trim();

        return completo.isEmpty() ? usuario.getUsername() : completo;
    }
}
