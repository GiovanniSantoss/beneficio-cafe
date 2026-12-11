package com.beneficio.backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.beneficio.backend.model.EtapaCalidad;
import com.beneficio.backend.model.EvaluacionCalidad;

@Repository
public interface EvaluacionCalidadRepository extends JpaRepository<EvaluacionCalidad, Long> {

    @Query("""
            select e from EvaluacionCalidad e
            join fetch e.usuario
            where e.lote.idLote = :idLote
            order by e.fechaHora desc, e.idEvaluacion desc
            """)
    List<EvaluacionCalidad> historialDeLote(@Param("idLote") Long idLote);

    Optional<EvaluacionCalidad> findFirstByLoteIdLoteAndEtapaOrderByFechaHoraDescIdEvaluacionDesc(
            Long idLote, EtapaCalidad etapa);

    @Query("""
            select e from EvaluacionCalidad e
            join fetch e.lote
            join fetch e.usuario
            order by e.lote.idLote asc, e.fechaHora desc, e.idEvaluacion desc
            """)
    List<EvaluacionCalidad> findAllConDetalle();
}
