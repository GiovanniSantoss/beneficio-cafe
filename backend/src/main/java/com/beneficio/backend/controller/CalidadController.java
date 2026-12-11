package com.beneficio.backend.controller;

import java.util.List;
import java.util.Map;

import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.beneficio.backend.dto.CalidadDetalleDTO;
import com.beneficio.backend.dto.CalidadLoteDTO;
import com.beneficio.backend.dto.RegistrarCalidadRequest;
import com.beneficio.backend.security.SecurityUtils;
import com.beneficio.backend.service.CalidadService;

@RestController
@RequestMapping("/calidad")
@CrossOrigin(origins = "*")
public class CalidadController {

    private final CalidadService calidadService;

    public CalidadController(CalidadService calidadService) {
        this.calidadService = calidadService;
    }

    @GetMapping("/lotes")
    public List<CalidadLoteDTO> listar() {
        return calidadService.resumenesPorLote().values().stream().toList();
    }

    @GetMapping("/lotes/{idLote}")
    public CalidadDetalleDTO detalle(@PathVariable Long idLote) {
        return calidadService.detalle(idLote);
    }

    @PostMapping("/lotes/{idLote}")
    public CalidadLoteDTO registrar(
            @PathVariable Long idLote,
            @RequestBody RegistrarCalidadRequest request) {

        return calidadService.registrar(
                idLote,
                request.etapa(),
                request.calificacion(),
                SecurityUtils.actual().idUsuario(),
                request.observaciones());
    }

    @GetMapping("/lotes/{idLote}/resumen")
    public CalidadLoteDTO resumen(@PathVariable Long idLote) {
        return calidadService.detalle(idLote).resumen();
    }

    @GetMapping("/estados")
    public Map<String, String> estados() {
        return Map.of(
                "PENDIENTE", CalidadService.PENDIENTE,
                "SIN_EVALUAR", CalidadService.SIN_EVALUAR,
                "COMPLETA", CalidadService.COMPLETA);
    }
}
