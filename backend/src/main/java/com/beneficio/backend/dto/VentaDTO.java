package com.beneficio.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import com.beneficio.backend.model.CalidadCafe;
import com.beneficio.backend.model.VarianteCafe;

public record VentaDTO(
        Long idVenta,
        LocalDateTime fechaVenta,
        Long idComprador,
        String comprador,
        List<VentaLoteDTO> lotes,
        VarianteCafe varianteCafe,
        CalidadCafe calidadOro,
        String presentacion,
        BigDecimal unidades,
        BigDecimal pesoUnitarioKg,
        BigDecimal cantidadKg,
        BigDecimal precioKg,
        BigDecimal importeTotal) {
}
