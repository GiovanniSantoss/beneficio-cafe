package com.beneficio.backend.dto;

import java.math.BigDecimal;

import com.beneficio.backend.model.CalidadCafe;
import com.beneficio.backend.model.Empleado;
import com.beneficio.backend.model.Lote;

public record ProcesoRequestDTO(
        Lote lote,
        Empleado empleado,
        String tipoProceso,
        BigDecimal pesoResultante,
        CalidadCafe calidad,
        Long idUsuario) {
}
