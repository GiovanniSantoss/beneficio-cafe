package com.beneficio.backend.controller;

import java.util.List;

import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.beneficio.backend.dto.PresentacionRequestDTO;
import com.beneficio.backend.model.Presentacion;
import com.beneficio.backend.service.PresentacionService;

@RestController
@RequestMapping("/presentaciones")
@CrossOrigin(origins = "*")
public class PresentacionController {

    private final PresentacionService presentacionService;

    public PresentacionController(PresentacionService presentacionService) {
        this.presentacionService = presentacionService;
    }

    @GetMapping
    public List<Presentacion> listar() {
        return presentacionService.listar();
    }

    @PutMapping
    public List<Presentacion> actualizar(@RequestBody List<PresentacionRequestDTO> cambios) {
        return presentacionService.actualizar(cambios);
    }
}
