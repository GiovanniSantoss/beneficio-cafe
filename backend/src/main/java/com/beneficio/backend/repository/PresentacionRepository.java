package com.beneficio.backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.beneficio.backend.model.Presentacion;

public interface PresentacionRepository extends JpaRepository<Presentacion, Long> {

    List<Presentacion> findAllByOrderByIdPresentacionAsc();

    Optional<Presentacion> findByNombreIgnoreCase(String nombre);
}
