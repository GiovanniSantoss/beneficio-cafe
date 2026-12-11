package com.beneficio.backend.model;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "recepcion")
public class Recepcion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_recepcion")
    private Long idRecepcion;

    @ManyToOne
    @JoinColumn(name = "id_productor", nullable = false)
    private Productor productor;

    @ManyToOne
    @JoinColumn(name = "id_cafetal", nullable = false)
    private Cafetal cafetal;

    @ManyToOne
    @JoinColumn(name = "id_usuario", nullable = false)
    private Usuario usuario;

    @ManyToOne
    @JoinColumn(name = "id_empleado")
    private Empleado empleado;

    @Column(name = "peso_inicial")
    private BigDecimal pesoInicial;

    

    @Column(name = "fecha_hora")
    private LocalDateTime fechaHora;

    @Enumerated(EnumType.STRING)
    @Column(name = "calidad_cafe")
    private CalidadCafe calidadCafe;

    @Enumerated(EnumType.STRING)
    @Column(name = "variante_cafe", length = 50)
    private VarianteCafe varianteCafe;

    @Column(name = "activo")
    private Boolean activo;

    @Column(name = "estado")
    private String estado = "PENDIENTE";

    // ===== GETTERS Y SETTERS =====
    public Long getIdRecepcion() {
        return idRecepcion;
    }

    public void setIdRecepcion(Long idRecepcion) {
        this.idRecepcion = idRecepcion;
    }

    public Productor getProductor() {
        return productor;
    }

    public void setProductor(Productor productor) {
        this.productor = productor;
    }

    public Cafetal getCafetal() {
        return cafetal;
    }

    public void setCafetal(Cafetal cafetal) {
        this.cafetal = cafetal;
    }

    public Usuario getUsuario() {
        return usuario;
    }

    public void setUsuario(Usuario usuario) {
        this.usuario = usuario;
    }

    public Empleado getEmpleado() {
        return empleado;
    }

    public void setEmpleado(Empleado empleado) {
        this.empleado = empleado;
    }

    public BigDecimal getPesoInicial() {
        return pesoInicial;
    }

    public void setPesoInicial(BigDecimal pesoInicial) {
        this.pesoInicial = pesoInicial;
    }

    

    public LocalDateTime getFechaHora() {
        return fechaHora;
    }

    public void setFechaHora(LocalDateTime fechaHora) {
        this.fechaHora = fechaHora;
    }

    public CalidadCafe getCalidadCafe() {
        return calidadCafe;
    }

    public void setCalidadCafe(CalidadCafe calidadCafe) {
        this.calidadCafe = calidadCafe;
    }

    public VarianteCafe getVarianteCafe() {
        return varianteCafe;
    }

    public void setVarianteCafe(VarianteCafe varianteCafe) {
        this.varianteCafe = varianteCafe;
    }

    public Boolean getActivo() {
        return activo;
    }

    public void setActivo(Boolean activo) {
        this.activo = activo;
    }

    public String getEstado() {
        return estado;
    }

    public void setEstado(String estado) {
        this.estado = estado;
    }
}
