package com.beneficio.backend.model;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;

@Entity
@Table(name = "venta")
public class Venta {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_venta")
    private Long idVenta;

    @ManyToOne
    @JoinColumn(name = "id_lote")
    private Lote lote;

    @OneToMany(mappedBy = "venta", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<VentaLote> detalles = new ArrayList<>();

    @ManyToOne
    @JoinColumn(name = "id_comprador", nullable = false)
    private Comprador comprador;

    /** Precio por kg congelado al momento de la venta. */
    @Column(name = "precio_kg", nullable = false, precision = 10, scale = 2)
    private BigDecimal precioKg;

    /** Cantidad final vendida en kg. */
    @Column(name = "cantidad_vendida", nullable = false, precision = 10, scale = 2)
    private BigDecimal cantidadVendida;

    @Column(name = "fecha_venta")
    private LocalDateTime fechaVenta;

    // ===== Snapshot histórico de la venta =====

    @Column(name = "importe_total", nullable = false, precision = 12, scale = 2)
    private BigDecimal importeTotal;

    @Enumerated(EnumType.STRING)
    @Column(name = "variante_cafe", length = 20)
    private VarianteCafe varianteCafe;

    @Enumerated(EnumType.STRING)
    @Column(name = "calidad_oro", length = 20)
    private CalidadCafe calidadOro;

    @Column(name = "presentacion", length = 50)
    private String presentacion;

    @Column(name = "peso_unitario_kg", precision = 10, scale = 2)
    private BigDecimal pesoUnitarioKg;

    @Column(name = "unidades", precision = 10, scale = 2)
    private BigDecimal unidades;

    // ===== GETTERS Y SETTERS =====

    public Long getIdVenta() {
        return idVenta;
    }

    public void setIdVenta(Long idVenta) {
        this.idVenta = idVenta;
    }

    public Lote getLote() {
        return lote;
    }

    public void setLote(Lote lote) {
        this.lote = lote;
    }

    public Comprador getComprador() {
        return comprador;
    }

    public void setComprador(Comprador comprador) {
        this.comprador = comprador;
    }

    public BigDecimal getPrecioKg() {
        return precioKg;
    }

    public void setPrecioKg(BigDecimal precioKg) {
        this.precioKg = precioKg;
    }

    public BigDecimal getCantidadVendida() {
        return cantidadVendida;
    }

    public void setCantidadVendida(BigDecimal cantidadVendida) {
        this.cantidadVendida = cantidadVendida;
    }

    public LocalDateTime getFechaVenta() {
        return fechaVenta;
    }

    public void setFechaVenta(LocalDateTime fechaVenta) {
        this.fechaVenta = fechaVenta;
    }

    public BigDecimal getImporteTotal() {
        return importeTotal;
    }

    public void setImporteTotal(BigDecimal importeTotal) {
        this.importeTotal = importeTotal;
    }

    public VarianteCafe getVarianteCafe() {
        return varianteCafe;
    }

    public void setVarianteCafe(VarianteCafe varianteCafe) {
        this.varianteCafe = varianteCafe;
    }

    public CalidadCafe getCalidadOro() {
        return calidadOro;
    }

    public void setCalidadOro(CalidadCafe calidadOro) {
        this.calidadOro = calidadOro;
    }

    public String getPresentacion() {
        return presentacion;
    }

    public void setPresentacion(String presentacion) {
        this.presentacion = presentacion;
    }

    public BigDecimal getPesoUnitarioKg() {
        return pesoUnitarioKg;
    }

    public void setPesoUnitarioKg(BigDecimal pesoUnitarioKg) {
        this.pesoUnitarioKg = pesoUnitarioKg;
    }

    public BigDecimal getUnidades() {
        return unidades;
    }

    public void setUnidades(BigDecimal unidades) {
        this.unidades = unidades;
    }

    public List<VentaLote> getDetalles() {
        return detalles;
    }

    public void setDetalles(List<VentaLote> detalles) {
        this.detalles = detalles;
    }
}
