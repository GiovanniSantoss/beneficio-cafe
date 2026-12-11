package com.beneficio.backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.beneficio.backend.model.Lote;

import jakarta.persistence.LockModeType;

@Repository
public interface LoteRepository extends JpaRepository<Lote, Long> {

    Optional<Lote> findByRecepcionIdRecepcion(Long idRecepcion);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select l from Lote l where l.idLote = :idLote")
    Optional<Lote> findByIdForUpdate(@Param("idLote") Long idLote);

    @Query("""
            select l from Lote l
            join fetch l.recepcion r
            join fetch r.productor
            join fetch r.cafetal
            """)
    List<Lote> findAllConDetalle();

}
