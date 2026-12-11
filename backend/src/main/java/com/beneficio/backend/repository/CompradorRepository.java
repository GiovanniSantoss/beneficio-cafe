package com.beneficio.backend.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.beneficio.backend.model.Comprador;

public interface CompradorRepository extends JpaRepository<Comprador, Long> {

    List<Comprador> findAllByOrderByNombreEmpresaAsc();

    List<Comprador> findByActivoTrueOrderByNombreEmpresaAsc();
}
