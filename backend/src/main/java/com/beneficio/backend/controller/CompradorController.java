package com.beneficio.backend.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.beneficio.backend.model.Comprador;
import com.beneficio.backend.repository.CompradorRepository;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/compradores")
@CrossOrigin(origins = "*")
public class CompradorController {

    private final CompradorRepository repository;

    public CompradorController(CompradorRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public List<Comprador> listar(
            @RequestParam(required = false) Boolean activos) {

        if (Boolean.TRUE.equals(activos)) {
            return repository.findByActivoTrueOrderByNombreEmpresaAsc();
        }

        return repository.findAllByOrderByNombreEmpresaAsc();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Comprador> obtenerPorId(@PathVariable Long id) {
        return repository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<Comprador> crear(@Valid @RequestBody Comprador comprador) {
        comprador.setIdComprador(null);

        if (comprador.getActivo() == null) {
            comprador.setActivo(true);
        }

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(repository.save(comprador));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Comprador> actualizar(
            @PathVariable Long id,
            @Valid @RequestBody Comprador compradorActualizado) {

        return repository.findById(id)
                .map(comprador -> {

                    comprador.setNombreEmpresa(compradorActualizado.getNombreEmpresa());
                    comprador.setDireccion(compradorActualizado.getDireccion());
                    comprador.setTelefono(compradorActualizado.getTelefono());
                    comprador.setContacto(compradorActualizado.getContacto());

                    if (compradorActualizado.getActivo() != null) {
                        comprador.setActivo(compradorActualizado.getActivo());
                    }

                    return ResponseEntity.ok(repository.save(comprador));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    /**
     * Alterna el estado activo (soft delete), igual que productores.
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable Long id) {
        return repository.findById(id)
                .map(comprador -> {
                    comprador.setActivo(!Boolean.TRUE.equals(comprador.getActivo()));
                    repository.save(comprador);
                    return ResponseEntity.noContent().<Void>build();
                })
                .orElse(ResponseEntity.notFound().build());
    }
}
