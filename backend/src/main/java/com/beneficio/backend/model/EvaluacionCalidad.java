package com.beneficio.backend.model;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

/**
 * Evaluación física del café por etapa.
 * Es un historial inmutable: las correcciones se guardan como filas nuevas.
 */
@Entity
@Table(name = "evaluacion_calidad")
public class EvaluacionCalidad {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_evaluacion")
    private Long idEvaluacion;

    @ManyToOne
    @JoinColumn(name = "id_lote", nullable = false)
    private Lote lote;

    @Enumerated(EnumType.STRING)
    @Column(name = "etapa", nullable = false)
    private EtapaCalidad etapa;

    @Enumerated(EnumType.STRING)
    @Column(name = "calificacion", nullable = false)
    private CalidadCafe calificacion;

    @Column(name = "fecha_hora", nullable = false)
    private LocalDateTime fechaHora;

    @ManyToOne
    @JoinColumn(name = "id_usuario", nullable = false)
    private Usuario usuario;

    @Column(name = "observaciones")
    private String observaciones;

    @PrePersist
    void asignarFecha() {
        if (fechaHora == null) {
            fechaHora = LocalDateTime.now();
        }
    }

    // ===== GETTERS Y SETTERS =====

    public Long getIdEvaluacion() {
        return idEvaluacion;
    }

    public void setIdEvaluacion(Long idEvaluacion) {
        this.idEvaluacion = idEvaluacion;
    }

    public Lote getLote() {
        return lote;
    }

    public void setLote(Lote lote) {
        this.lote = lote;
    }

    public EtapaCalidad getEtapa() {
        return etapa;
    }

    public void setEtapa(EtapaCalidad etapa) {
        this.etapa = etapa;
    }

    public CalidadCafe getCalificacion() {
        return calificacion;
    }

    public void setCalificacion(CalidadCafe calificacion) {
        this.calificacion = calificacion;
    }

    public LocalDateTime getFechaHora() {
        return fechaHora;
    }

    public void setFechaHora(LocalDateTime fechaHora) {
        this.fechaHora = fechaHora;
    }

    public Usuario getUsuario() {
        return usuario;
    }

    public void setUsuario(Usuario usuario) {
        this.usuario = usuario;
    }

    public String getObservaciones() {
        return observaciones;
    }

    public void setObservaciones(String observaciones) {
        this.observaciones = observaciones;
    }
}
