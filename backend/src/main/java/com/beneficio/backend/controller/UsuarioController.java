package com.beneficio.backend.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.beneficio.backend.dto.CambiarRolRequest;
import com.beneficio.backend.dto.UsuarioDTO;
import com.beneficio.backend.dto.UsuarioRequest;
import com.beneficio.backend.security.SecurityUtils;
import com.beneficio.backend.service.UsuarioService;

@RestController
@RequestMapping("/usuarios")
public class UsuarioController {

    private final UsuarioService usuarioService;

    public UsuarioController(UsuarioService usuarioService) {
        this.usuarioService = usuarioService;
    }

    @GetMapping
    public List<UsuarioDTO> listar(
            @RequestParam(defaultValue = "false") boolean incluirEliminados) {

        return usuarioService.listar(incluirEliminados);
    }

    @PostMapping
    public ResponseEntity<UsuarioDTO> crear(@RequestBody UsuarioRequest request) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(usuarioService.crear(request));
    }

    @PutMapping("/{id}")
    public UsuarioDTO actualizar(
            @PathVariable Long id,
            @RequestBody UsuarioRequest request) {

        return usuarioService.actualizar(
                id,
                request,
                SecurityUtils.actual());
    }

    @PutMapping("/{id}/rol")
    public UsuarioDTO cambiarRol(
            @PathVariable Long id,
            @RequestBody CambiarRolRequest request) {

        return usuarioService.cambiarRol(
                id,
                request.rol(),
                SecurityUtils.actual());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable Long id) {

        usuarioService.eliminar(id, SecurityUtils.actual());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/reactivar")
    public UsuarioDTO reactivar(@PathVariable Long id) {

        return usuarioService.reactivar(id);
    }
}
