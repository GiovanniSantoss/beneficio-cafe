package com.beneficio.backend.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.beneficio.backend.model.Venta;

public interface VentaRepository extends JpaRepository<Venta, Long> {

    @Query("select distinct v from Venta v left join v.detalles d "
            + "where d.lote.idLote = :idLote or v.lote.idLote = :idLote")
    List<Venta> findByLoteEnDetalle(@Param("idLote") Long idLote);

    List<Venta> findAllByOrderByFechaVentaDescIdVentaDesc();
}
