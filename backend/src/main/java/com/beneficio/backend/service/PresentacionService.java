package com.beneficio.backend.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.beneficio.backend.dto.PresentacionRequestDTO;
import com.beneficio.backend.model.Presentacion;
import com.beneficio.backend.repository.PresentacionRepository;

@Service
public class PresentacionService {

    private static final String GRANEL = "granel";

    private final PresentacionRepository presentacionRepository;

    public PresentacionService(PresentacionRepository presentacionRepository) {
        this.presentacionRepository = presentacionRepository;
    }

    public List<Presentacion> listar() {
        return presentacionRepository.findAllByOrderByIdPresentacionAsc();
    }

    @Transactional
    public List<Presentacion> actualizar(List<PresentacionRequestDTO> cambios) {

        if (cambios == null || cambios.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "No hay presentaciones para actualizar");
        }

        for (PresentacionRequestDTO cambio : cambios) {

            if (cambio.idPresentacion() == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "La presentación es obligatoria");
            }

            Presentacion presentacion = presentacionRepository
                    .findById(cambio.idPresentacion())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND, "Presentación no encontrada"));

            boolean esGranel = GRANEL.equalsIgnoreCase(presentacion.getNombre());

            if (esGranel) {
                presentacion.setPesoKg(null);
            } else {
                BigDecimal peso = cambio.pesoKg();

                if (peso == null || peso.compareTo(BigDecimal.ZERO) <= 0) {
                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "El peso de " + presentacion.getNombre() + " debe ser mayor a 0");
                }

                presentacion.setPesoKg(peso);
            }

            presentacion.setFechaActualizacion(LocalDateTime.now());
            presentacionRepository.save(presentacion);
        }

        return listar();
    }
}
