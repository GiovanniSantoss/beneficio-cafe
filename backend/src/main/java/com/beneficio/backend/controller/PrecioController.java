package com.beneficio.backend.controller;

import java.util.List;

import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.beneficio.backend.dto.PrecioRequestDTO;
import com.beneficio.backend.model.Precio;
import com.beneficio.backend.service.PrecioService;

@RestController
@RequestMapping("/precios")
@CrossOrigin(origins = "*")
public class PrecioController {

    private final PrecioService precioService;

    public PrecioController(PrecioService precioService) {
        this.precioService = precioService;
    }

    @GetMapping
    public List<Precio> listar() {
        return precioService.listar();
    }

    @PutMapping
    public List<Precio> actualizar(@RequestBody List<PrecioRequestDTO> cambios) {
        return precioService.actualizar(cambios);
    }
}
