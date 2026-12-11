package com.beneficio.backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.beneficio.backend.model.CalidadCafe;
import com.beneficio.backend.model.Precio;
import com.beneficio.backend.model.VarianteCafe;

public interface PrecioRepository extends JpaRepository<Precio, Long> {

    List<Precio> findAllByOrderByVarianteCafeAscCalidadAsc();

    Optional<Precio> findByVarianteCafeAndCalidad(
            VarianteCafe varianteCafe,
            CalidadCafe calidad);

    Optional<Precio> findByVarianteCafeAndCalidadAndActivoTrue(
            VarianteCafe varianteCafe,
            CalidadCafe calidad);
}
