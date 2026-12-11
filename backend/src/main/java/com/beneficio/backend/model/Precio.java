package com.beneficio.backend.model;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "precio_cafe")
public class Precio {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_precio")
    private Long idPrecio;

    @Enumerated(EnumType.STRING)
    @Column(name = "variante_cafe", nullable = false, length = 20)
    private VarianteCafe varianteCafe;

    @Enumerated(EnumType.STRING)
    @Column(name = "calidad", nullable = false, length = 20)
    private CalidadCafe calidad;

    @Column(name = "precio_kg", nullable = false, precision = 10, scale = 2)
    private BigDecimal precioKg;

    @Column(name = "activo")
    private Boolean activo = true;

    @Column(name = "fecha_actualizacion")
    private LocalDateTime fechaActualizacion;

    // ===== GETTERS Y SETTERS =====

    public Long getIdPrecio() {
        return idPrecio;
    }

    public void setIdPrecio(Long idPrecio) {
        this.idPrecio = idPrecio;
    }

    public VarianteCafe getVarianteCafe() {
        return varianteCafe;
    }

    public void setVarianteCafe(VarianteCafe varianteCafe) {
        this.varianteCafe = varianteCafe;
    }

    public CalidadCafe getCalidad() {
        return calidad;
    }

    public void setCalidad(CalidadCafe calidad) {
        this.calidad = calidad;
    }

    public BigDecimal getPrecioKg() {
        return precioKg;
    }

    public void setPrecioKg(BigDecimal precioKg) {
        this.precioKg = precioKg;
    }

    public Boolean getActivo() {
        return activo;
    }

    public void setActivo(Boolean activo) {
        this.activo = activo;
    }

    public LocalDateTime getFechaActualizacion() {
        return fechaActualizacion;
    }

    public void setFechaActualizacion(LocalDateTime fechaActualizacion) {
        this.fechaActualizacion = fechaActualizacion;
    }
}
