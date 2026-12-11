package com.beneficio.backend.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.beneficio.backend.dto.PrecioRequestDTO;
import com.beneficio.backend.model.Precio;
import com.beneficio.backend.repository.PrecioRepository;

@Service
public class PrecioService {

    private final PrecioRepository precioRepository;

    public PrecioService(PrecioRepository precioRepository) {
        this.precioRepository = precioRepository;
    }

    public List<Precio> listar() {
        return precioRepository.findAllByOrderByVarianteCafeAscCalidadAsc();
    }

    @Transactional
    public List<Precio> actualizar(List<PrecioRequestDTO> cambios) {

        if (cambios == null || cambios.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "No hay precios para actualizar");
        }

        for (PrecioRequestDTO cambio : cambios) {

            if (cambio.varianteCafe() == null || cambio.calidad() == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Variedad y calidad son obligatorias");
            }

            BigDecimal precioKg = cambio.precioKg();

            if (precioKg == null || precioKg.compareTo(BigDecimal.ZERO) < 0) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "El precio por kg no puede ser negativo");
            }

            Precio precio = precioRepository
                    .findByVarianteCafeAndCalidad(cambio.varianteCafe(), cambio.calidad())
                    .orElseGet(Precio::new);

            precio.setVarianteCafe(cambio.varianteCafe());
            precio.setCalidad(cambio.calidad());
            precio.setPrecioKg(precioKg);
            precio.setActivo(true);
            precio.setFechaActualizacion(LocalDateTime.now());

            precioRepository.save(precio);
        }

        return listar();
    }
}
