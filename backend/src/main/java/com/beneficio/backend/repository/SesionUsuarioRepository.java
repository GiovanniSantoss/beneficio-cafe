package com.beneficio.backend.repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.beneficio.backend.model.SesionUsuario;

public interface SesionUsuarioRepository extends JpaRepository<SesionUsuario, Long> {

    Optional<SesionUsuario> findByTokenHashAndActivaTrue(String tokenHash);

    Optional<SesionUsuario> findFirstByIdUsuarioAndActivaTrue(Long idUsuario);

    List<SesionUsuario> findByActivaTrueOrderByFechaInicioDesc();

    @Query("select s from SesionUsuario s where s.activa = false order by s.fechaCierre desc")
    List<SesionUsuario> historial(Pageable pageable);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            update SesionUsuario s
               set s.activa = false,
                   s.fechaCierre = :fecha,
                   s.motivoCierre = :motivo,
                   s.cerradaPor = :cerradaPor
             where s.idUsuario = :idUsuario
               and s.activa = true
            """)
    int cerrarTodasDeUsuario(
            @Param("idUsuario") Long idUsuario,
            @Param("fecha") LocalDateTime fecha,
            @Param("motivo") String motivo,
            @Param("cerradaPor") Long cerradaPor);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            update SesionUsuario s
               set s.activa = false,
                   s.fechaCierre = :fecha,
                   s.motivoCierre = :motivo
             where s.activa = true
               and s.ultimaActividad < :limite
            """)
    int cerrarExpiradas(
            @Param("limite") LocalDateTime limite,
            @Param("fecha") LocalDateTime fecha,
            @Param("motivo") String motivo);
}
