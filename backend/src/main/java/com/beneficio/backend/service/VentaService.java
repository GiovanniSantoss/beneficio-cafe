package com.beneficio.backend.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.beneficio.backend.dto.CalidadLoteDTO;
import com.beneficio.backend.dto.VentaDTO;
import com.beneficio.backend.dto.VentaLoteDTO;
import com.beneficio.backend.dto.VentaLoteRequestDTO;
import com.beneficio.backend.dto.VentaRequestDTO;
import com.beneficio.backend.model.Cafetal;
import com.beneficio.backend.model.CalidadCafe;
import com.beneficio.backend.model.Comprador;
import com.beneficio.backend.model.Lote;
import com.beneficio.backend.model.Precio;
import com.beneficio.backend.model.Presentacion;
import com.beneficio.backend.model.Productor;
import com.beneficio.backend.model.Recepcion;
import com.beneficio.backend.model.VarianteCafe;
import com.beneficio.backend.model.Venta;
import com.beneficio.backend.model.VentaLote;
import com.beneficio.backend.repository.CompradorRepository;
import com.beneficio.backend.repository.LoteRepository;
import com.beneficio.backend.repository.PrecioRepository;
import com.beneficio.backend.repository.PresentacionRepository;
import com.beneficio.backend.repository.VentaRepository;

@Service
public class VentaService {

    private static final BigDecimal CERO = BigDecimal.ZERO;

    private final VentaRepository ventaRepository;
    private final CompradorRepository compradorRepository;
    private final LoteRepository loteRepository;
    private final PresentacionRepository presentacionRepository;
    private final PrecioRepository precioRepository;
    private final CalidadService calidadService;
    private final InventarioService inventarioService;

    public VentaService(
            VentaRepository ventaRepository,
            CompradorRepository compradorRepository,
            LoteRepository loteRepository,
            PresentacionRepository presentacionRepository,
            PrecioRepository precioRepository,
            CalidadService calidadService,
            InventarioService inventarioService) {

        this.ventaRepository = ventaRepository;
        this.compradorRepository = compradorRepository;
        this.loteRepository = loteRepository;
        this.presentacionRepository = presentacionRepository;
        this.precioRepository = precioRepository;
        this.calidadService = calidadService;
        this.inventarioService = inventarioService;
    }

    @Transactional(readOnly = true)
    public List<VentaDTO> listar() {
        return ventaRepository.findAllByOrderByFechaVentaDescIdVentaDesc()
                .stream()
                .map(this::toDTO)
                .toList();
    }

    @Transactional
    public VentaDTO crear(VentaRequestDTO request) {

        Comprador comprador = compradorRepository.findById(request.idComprador())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Comprador no encontrado"));

        if (!Boolean.TRUE.equals(comprador.getActivo())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "El comprador está inactivo");
        }

        Presentacion presentacion = presentacionRepository.findById(request.idPresentacion())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Presentación no encontrada"));

        if (!Boolean.TRUE.equals(presentacion.getActivo())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "La presentación está inactiva");
        }

        BigDecimal unidades = request.unidades().setScale(2, RoundingMode.HALF_UP);

        if (unidades.compareTo(CERO) <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Las unidades deben ser mayores a 0");
        }

        BigDecimal pesoUnitario;
        BigDecimal kgSolicitado;

        if (presentacion.getPesoKg() == null) {
            pesoUnitario = BigDecimal.ONE;
            kgSolicitado = unidades;
        } else {
            pesoUnitario = presentacion.getPesoKg();

            if (pesoUnitario.compareTo(CERO) <= 0) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "El peso de la presentación no es válido");
            }

            kgSolicitado = unidades.multiply(pesoUnitario);
        }

        kgSolicitado = kgSolicitado.setScale(2, RoundingMode.HALF_UP);

        if (kgSolicitado.compareTo(CERO) <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "La cantidad en kg debe ser mayor a 0");
        }

        VarianteCafe varianteSel = request.varianteCafe();
        CalidadCafe calidadSel = request.calidad();

        boolean legado = request.lotes() == null || request.lotes().isEmpty();

        if (legado && request.idLote() != null) {
            Lote loteLegado = loteRepository.findById(request.idLote())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Lote #" + request.idLote() + " no encontrado"));

            if (varianteSel == null) {
                varianteSel = loteLegado.getRecepcion() == null
                        ? null
                        : loteLegado.getRecepcion().getVarianteCafe();
            }

            if (calidadSel == null) {
                calidadSel = calidadOroDe(calidadService.resumenDe(loteLegado));
            }
        }

        if (varianteSel == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Selecciona la variedad del café");
        }

        if (calidadSel == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Selecciona la calidad ORO del café");
        }

        final VarianteCafe variante = varianteSel;
        final CalidadCafe calidad = calidadSel;

        List<VentaLoteRequestDTO> lineas = lineasDe(request, kgSolicitado);
        Map<Long, Lote> lotes = new LinkedHashMap<>();
        Map<Long, BigDecimal> asignaciones = new LinkedHashMap<>();
        BigDecimal asignado = CERO;

        for (VentaLoteRequestDTO linea : lineas) {

            if (linea == null || linea.idLote() == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Hay un lote sin seleccionar");
            }

            if (linea.cantidadKg() == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Indica los kilogramos a usar en cada lote");
            }

            BigDecimal cantidad = linea.cantidadKg().setScale(2, RoundingMode.HALF_UP);

            if (cantidad.compareTo(CERO) <= 0) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Los kilogramos por lote deben ser mayores a 0");
            }

            if (lotes.containsKey(linea.idLote())) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "El lote #" + linea.idLote() + " está repetido");
            }

            Lote lote = loteRepository.findById(linea.idLote())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Lote #" + linea.idLote() + " no encontrado"));

            validarLote(lote, variante, calidad);

            BigDecimal stock = inventarioService.stockDeLote(lote.getIdLote());

            if (cantidad.compareTo(stock) > 0) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "El lote #" + lote.getIdLote() + " solo tiene "
                                + stock.toPlainString() + " kg disponibles");
            }

            lotes.put(lote.getIdLote(), lote);
            asignaciones.put(lote.getIdLote(), cantidad);
            asignado = asignado.add(cantidad);
        }

        if (asignado.compareTo(kgSolicitado) != 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Los kg asignados (" + asignado.toPlainString()
                            + ") no coinciden con los solicitados ("
                            + kgSolicitado.toPlainString() + ")");
        }

        Precio precio = precioRepository
                .findByVarianteCafeAndCalidadAndActivoTrue(variante, calidad)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "No hay precio configurado para "
                                + nombreVariante(variante) + " " + nombreCalidad(calidad)));

        BigDecimal precioKg = precio.getPrecioKg();

        if (precioKg == null || precioKg.compareTo(CERO) <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Configura el precio por kg de "
                            + nombreVariante(variante) + " " + nombreCalidad(calidad));
        }

        BigDecimal importeTotal = kgSolicitado.multiply(precioKg).setScale(2, RoundingMode.HALF_UP);

        for (Map.Entry<Long, Lote> entry : lotes.entrySet()) {

            Lote lote = entry.getValue();
            BigDecimal cantidad = asignaciones.get(entry.getKey());
            BigDecimal nuevoStock;

            try {
                nuevoStock = inventarioService.descontarPorVenta(lote, cantidad);
            } catch (RuntimeException ex) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, ex.getMessage());
            }

            lote.setPesoActual(nuevoStock);

            if (nuevoStock.compareTo(CERO) == 0) {
                lote.setActivo(false);
            }

            loteRepository.save(lote);
        }

        Venta venta = new Venta();
        venta.setComprador(comprador);
        venta.setPrecioKg(precioKg);
        venta.setCantidadVendida(kgSolicitado);
        venta.setImporteTotal(importeTotal);
        venta.setVarianteCafe(variante);
        venta.setCalidadOro(calidad);
        venta.setPresentacion(presentacion.getNombre());
        venta.setPesoUnitarioKg(pesoUnitario);
        venta.setUnidades(unidades);
        venta.setFechaVenta(LocalDateTime.now());

        for (Map.Entry<Long, Lote> entry : lotes.entrySet()) {
            VentaLote detalle = new VentaLote();
            detalle.setVenta(venta);
            detalle.setLote(entry.getValue());
            detalle.setCantidadKg(asignaciones.get(entry.getKey()));
            venta.getDetalles().add(detalle);
        }

        Venta guardada = ventaRepository.save(venta);

        return toDTO(guardada);
    }

    private List<VentaLoteRequestDTO> lineasDe(VentaRequestDTO request, BigDecimal kgSolicitado) {

        if (request.lotes() != null && !request.lotes().isEmpty()) {
            return request.lotes();
        }

        if (request.idLote() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Selecciona al menos un lote");
        }

        return List.of(new VentaLoteRequestDTO(request.idLote(), kgSolicitado));
    }

    private void validarLote(Lote lote, VarianteCafe variante, CalidadCafe calidad) {

        Long idLote = lote.getIdLote();

        if (!"ORO".equalsIgnoreCase(lote.getEstadoCafe())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "El lote #" + idLote + " no está en etapa ORO");
        }

        if (!Boolean.TRUE.equals(lote.getActivo())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "El lote #" + idLote + " está inactivo");
        }

        VarianteCafe varianteLote = lote.getRecepcion() == null
                ? null
                : lote.getRecepcion().getVarianteCafe();

        if (varianteLote == null) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "El lote #" + idLote + " no tiene variedad registrada");
        }

        if (varianteLote != variante) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "El lote #" + idLote + " es " + nombreVariante(varianteLote)
                            + " y la venta es " + nombreVariante(variante));
        }

        CalidadCafe calidadLote = calidadOroDe(calidadService.resumenDe(lote));

        if (calidadLote == null) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "El lote #" + idLote + " no tiene evaluación de calidad ORO completa");
        }

        if (calidadLote != calidad) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "El lote #" + idLote + " es de calidad " + nombreCalidad(calidadLote)
                            + " y la venta es " + nombreCalidad(calidad));
        }
    }

    private VentaDTO toDTO(Venta venta) {

        List<VentaLoteDTO> lotes = new ArrayList<>();

        for (VentaLote detalle : venta.getDetalles()) {
            lotes.add(toLoteDTO(detalle.getLote(), detalle.getCantidadKg()));
        }

        if (lotes.isEmpty() && venta.getLote() != null) {
            lotes.add(toLoteDTO(venta.getLote(), venta.getCantidadVendida()));
        }

        lotes.sort(Comparator.comparing(
                VentaLoteDTO::idLote,
                Comparator.nullsLast(Comparator.naturalOrder())));

        return new VentaDTO(
                venta.getIdVenta(),
                venta.getFechaVenta(),
                venta.getComprador() == null ? null : venta.getComprador().getIdComprador(),
                venta.getComprador() == null ? null : venta.getComprador().getNombreEmpresa(),
                lotes,
                venta.getVarianteCafe(),
                venta.getCalidadOro(),
                venta.getPresentacion(),
                venta.getUnidades(),
                venta.getPesoUnitarioKg(),
                venta.getCantidadVendida(),
                venta.getPrecioKg(),
                venta.getImporteTotal());
    }

    private VentaLoteDTO toLoteDTO(Lote lote, BigDecimal cantidadKg) {
        return new VentaLoteDTO(
                lote == null ? null : lote.getIdLote(),
                nombreProductor(lote),
                nombreCafetal(lote),
                lote == null || lote.getRecepcion() == null
                        ? null
                        : ubicacionDe(lote.getRecepcion()),
                cantidadKg);
    }

    private String nombreProductor(Lote lote) {

        if (lote == null || lote.getRecepcion() == null || lote.getRecepcion().getProductor() == null) {
            return null;
        }

        Productor productor = lote.getRecepcion().getProductor();
        String nombre = ((productor.getNombre() == null ? "" : productor.getNombre()) + " "
                + (productor.getApellido() == null ? "" : productor.getApellido())).trim();

        return nombre.isEmpty() ? null : nombre;
    }

    private String nombreCafetal(Lote lote) {

        if (lote == null || lote.getRecepcion() == null) {
            return null;
        }

        Cafetal cafetal = lote.getRecepcion().getCafetal();

        if (cafetal == null) {
            return null;
        }

        String parcela = cafetal.getNumParcela() == null ? "" : cafetal.getNumParcela().trim();
        String ubicacion = cafetal.getUbicacion() == null ? "" : cafetal.getUbicacion().trim();

        if (!parcela.isEmpty() && !ubicacion.isEmpty()) {
            return parcela + " · " + ubicacion;
        }

        if (!parcela.isEmpty()) {
            return parcela;
        }

        if (!ubicacion.isEmpty()) {
            return ubicacion;
        }

        return cafetal.getIdCafetal() == null ? null : "Cafetal " + cafetal.getIdCafetal();
    }

    private String ubicacionDe(Recepcion recepcion) {
        Cafetal cafetal = recepcion.getCafetal();
        return cafetal == null ? null : cafetal.getUbicacion();
    }

    private String nombreVariante(VarianteCafe variante) {
        return variante == VarianteCafe.ARABICA ? "Arábica" : "Robusta";
    }

    private CalidadCafe calidadOroDe(CalidadLoteDTO calidad) {

        if (calidad == null || calidad.etapas() == null) {
            return null;
        }

        return calidad.etapas().stream()
                .filter(etapa -> "ORO".equalsIgnoreCase(etapa.etapa()))
                .map(etapa -> etapa.calificacion())
                .filter(calificacion -> calificacion != null)
                .findFirst()
                .orElse(null);
    }

    private String nombreCalidad(CalidadCafe calidad) {
        return calidad == CalidadCafe.BUENA ? "Buena" : "Regular";
    }
}
