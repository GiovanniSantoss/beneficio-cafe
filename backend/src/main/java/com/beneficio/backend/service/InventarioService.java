package com.beneficio.backend.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.Normalizer;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.beneficio.backend.dto.CafetalResumenDTO;
import com.beneficio.backend.dto.CalidadLoteDTO;
import com.beneficio.backend.dto.InventarioCalidadDetalleDTO;
import com.beneficio.backend.dto.InventarioCalidadItemDTO;
import com.beneficio.backend.dto.InventarioCalidadResumenDTO;
import com.beneficio.backend.dto.InventarioDetalleDTO;
import com.beneficio.backend.dto.InventarioItemDTO;
import com.beneficio.backend.dto.InventarioResumenDTO;
import com.beneficio.backend.dto.InventarioVariedadDetalleDTO;
import com.beneficio.backend.dto.InventarioVariedadItemDTO;
import com.beneficio.backend.dto.InventarioVariedadResumenDTO;
import com.beneficio.backend.dto.ProcesoHistorialDTO;
import com.beneficio.backend.dto.ProductorResumenDTO;
import com.beneficio.backend.dto.RecepcionResumenDTO;
import com.beneficio.backend.dto.VentaHistorialDTO;
import com.beneficio.backend.model.Cafetal;
import com.beneficio.backend.model.CalidadCafe;
import com.beneficio.backend.model.Inventario;
import com.beneficio.backend.model.Lote;
import com.beneficio.backend.model.Procesos;
import com.beneficio.backend.model.Productor;
import com.beneficio.backend.model.Recepcion;
import com.beneficio.backend.model.VarianteCafe;
import com.beneficio.backend.model.Venta;
import com.beneficio.backend.repository.InventarioRepository;
import com.beneficio.backend.repository.LoteRepository;
import com.beneficio.backend.repository.ProcesosRepository;
import com.beneficio.backend.repository.VentaRepository;

@Service
public class InventarioService {

    public static final String VENDIBLE = "VENDIBLE";
    public static final String EN_PROCESO = "EN_PROCESO";
    public static final String AGOTADO = "AGOTADO";
    public static final String CANCELADO = "CANCELADO";
    public static final String SIN_INVENTARIO = "SIN_INVENTARIO";

    private static final BigDecimal CERO = BigDecimal.ZERO;

    private final InventarioRepository inventarioRepository;
    private final LoteRepository loteRepository;
    private final ProcesosRepository procesosRepository;
    private final VentaRepository ventaRepository;
    private final CalidadService calidadService;

    public InventarioService(
            InventarioRepository inventarioRepository,
            LoteRepository loteRepository,
            ProcesosRepository procesosRepository,
            VentaRepository ventaRepository,
            CalidadService calidadService) {

        this.inventarioRepository = inventarioRepository;
        this.loteRepository = loteRepository;
        this.procesosRepository = procesosRepository;
        this.ventaRepository = ventaRepository;
        this.calidadService = calidadService;
    }

    // =================================================================
    // CONSULTAS
    // =================================================================

    public InventarioResumenDTO resumen() {

        List<Lote> lotes = loteRepository.findAllConDetalle();
        Map<Long, Inventario> inventarios = mapaInventarios();
        Map<Long, CalidadLoteDTO> calidades = calidadService.resumenesPorLote();

        BigDecimal kgTotales = CERO;
        Map<String, BigDecimal> kgPorEtapa = new LinkedHashMap<>();
        kgPorEtapa.put("CEREZA", CERO);
        kgPorEtapa.put("PERGAMINO", CERO);
        kgPorEtapa.put("ORO", CERO);

        long lotesConStock = 0;
        long lotesOroVendibles = 0;
        long lotesCancelados = 0;
        long lotesAgotados = 0;
        long lotesSinInventario = 0;

        List<Lote> lotesParaCalidad = new ArrayList<>();
        List<VariedadAcumulado> lotesParaVariedad = new ArrayList<>();

        for (Lote lote : lotes) {

            if (esCancelado(lote)) {
                lotesCancelados++;
                continue;
            }

            Inventario inv = inventarios.get(lote.getIdLote());

            if (inv == null) {
                if (Boolean.TRUE.equals(lote.getActivo())) {
                    lotesSinInventario++;
                }
                continue;
            }

            if (!Boolean.TRUE.equals(inv.getActivo())) {
                continue;
            }

            BigDecimal stock = stockDe(inv);

            if (stock.compareTo(CERO) > 0) {
                lotesConStock++;
                kgTotales = kgTotales.add(stock);

                String etapa = lote.getEstadoCafe() == null ? "" : lote.getEstadoCafe().toUpperCase(Locale.ROOT);
                kgPorEtapa.merge(etapa, stock, BigDecimal::add);

                if ("ORO".equals(etapa) && Boolean.TRUE.equals(lote.getActivo())) {
                    lotesOroVendibles++;
                }
            } else {
                lotesAgotados++;
            }

            lotesParaCalidad.add(lote);

            VarianteCafe variante = lote.getRecepcion() == null ? null : lote.getRecepcion().getVarianteCafe();
            if (variante != null) {
                lotesParaVariedad.add(new VariedadAcumulado(variante, stock));
            }
        }

        return new InventarioResumenDTO(
                kgTotales,
                kgPorEtapa,
                lotes.size(),
                lotesConStock,
                lotesOroVendibles,
                lotesCancelados,
                lotesAgotados,
                lotesSinInventario,
                construirResumenCalidad(lotesParaCalidad, calidades),
                construirResumenVariedades(lotesParaVariedad));
    }

    public List<InventarioItemDTO> listar(String etapa, String estado, String q, Boolean soloVendibles) {

        List<Lote> lotes = loteRepository.findAllConDetalle();
        Map<Long, Inventario> inventarios = mapaInventarios();
        Map<Long, CalidadLoteDTO> calidades = calidadService.resumenesPorLote();

        String texto = normalizar(q);
        String etapaFiltro = etapa == null ? "" : etapa.trim().toUpperCase(Locale.ROOT);
        String estadoFiltro = estado == null ? "" : estado.trim().toUpperCase(Locale.ROOT);

        return lotes.stream()
                .map(lote -> toItem(
                        lote,
                        inventarios.get(lote.getIdLote()),
                        calidades.get(lote.getIdLote())))
                .filter(item -> etapaFiltro.isEmpty()
                        || "TODAS".equals(etapaFiltro)
                        || etapaFiltro.equalsIgnoreCase(item.estadoCafe()))
                .filter(item -> coincideEstado(item, estadoFiltro))
                .filter(item -> Boolean.TRUE.equals(soloVendibles) ? item.vendible() : true)
                .filter(item -> texto.isEmpty() || coincideTexto(item, texto))
                .sorted(Comparator.comparing(InventarioItemDTO::idLote))
                .collect(Collectors.toList());
    }

    public InventarioDetalleDTO detalle(Long idLote) {

        Lote lote = loteRepository.findById(idLote)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Lote no encontrado"));

        Inventario inv = inventarioRepository.findByLoteIdLote(idLote).orElse(null);
        InventarioItemDTO item = toItem(lote, inv, calidadService.resumenDe(lote));

        List<ProcesoHistorialDTO> procesos = procesosRepository.findByLote_IdLote(idLote).stream()
                .sorted(Comparator.comparing(Procesos::getFecha,
                        Comparator.nullsLast(Comparator.naturalOrder())))
                .map(this::toProceso)
                .collect(Collectors.toList());

        List<VentaHistorialDTO> ventas = ventaRepository.findByLoteEnDetalle(idLote).stream()
                .sorted(Comparator.comparing(Venta::getFechaVenta,
                        Comparator.nullsLast(Comparator.naturalOrder())))
                .map(venta -> toVenta(venta, idLote))
                .collect(Collectors.toList());

        return new InventarioDetalleDTO(
                item,
                lote.getEstado(),
                lote.getFechaCreacion(),
                lote.getPesoActual(),
                procesos,
                ventas,
                alertas(lote, inv));
    }

    public List<InventarioCalidadDetalleDTO> detalleCalidad() {

        Map<Long, Inventario> inventarios = mapaInventarios();
        Map<Long, CalidadLoteDTO> calidades = calidadService.resumenesPorLote();
        List<InventarioCalidadDetalleDTO> filas = new ArrayList<>();

        for (Lote lote : loteRepository.findAllConDetalle()) {

            if (esCancelado(lote)) {
                continue;
            }

            Inventario inv = inventarios.get(lote.getIdLote());
            if (inv == null || !Boolean.TRUE.equals(inv.getActivo())) {
                continue;
            }

            CalidadLoteDTO calidad = calidades.get(lote.getIdLote());
            if (calidad == null || calidad.etapas() == null) {
                continue;
            }

            for (var etapa : calidad.etapas()) {
                if (etapa.calificacion() == null) {
                    continue;
                }

                filas.add(new InventarioCalidadDetalleDTO(
                        lote.getIdLote(),
                        nombreProductor(lote),
                        nombreCafetal(lote),
                        nombreVarianteEnum(varianteDe(lote)),
                        lote.getEstadoCafe(),
                        etapa.etapa(),
                        etapa.calificacion().name(),
                        etapa.fechaHora(),
                        stockDe(inv)));
            }
        }

        filas.sort(Comparator
                .comparing(InventarioCalidadDetalleDTO::idLote)
                .thenComparing(this::ordenEtapa)
                .thenComparing(InventarioCalidadDetalleDTO::fechaEvaluacion,
                        Comparator.nullsLast(Comparator.reverseOrder())));

        return filas;
    }

    public List<InventarioVariedadDetalleDTO> detalleVariedades() {

        Map<Long, Inventario> inventarios = mapaInventarios();
        List<InventarioVariedadDetalleDTO> filas = new ArrayList<>();

        for (Lote lote : loteRepository.findAllConDetalle()) {

            if (esCancelado(lote)) {
                continue;
            }

            Inventario inv = inventarios.get(lote.getIdLote());
            if (inv == null || !Boolean.TRUE.equals(inv.getActivo())) {
                continue;
            }

            VarianteCafe variante = varianteDe(lote);
            if (variante == null) {
                continue;
            }

            filas.add(new InventarioVariedadDetalleDTO(
                    lote.getIdLote(),
                    nombreProductor(lote),
                    nombreCafetal(lote),
                    variante.name(),
                    nombreVariante(variante),
                    lote.getEstadoCafe(),
                    stockDe(inv),
                    calcularEstado(lote, inv),
                    inv.getFechaActualizacion()));
        }

        filas.sort(Comparator
                .comparing(InventarioVariedadDetalleDTO::idLote));

        return filas;
    }

    // =================================================================
    // MUTACIONES (uso interno, no expuestas como CRUD)
    // =================================================================

    @Transactional
    public Inventario crearParaLote(Lote lote, BigDecimal stock) {

        Inventario inv = inventarioRepository.findByLoteIdLote(lote.getIdLote())
                .orElseGet(Inventario::new);

        inv.setLote(lote);
        inv.setStockActual(stock == null ? CERO : stock);
        inv.setActivo(true);
        inv.setFechaActualizacion(LocalDateTime.now());

        return inventarioRepository.save(inv);
    }

    @Transactional
    public void actualizarStock(Lote lote, BigDecimal stock) {

        Inventario inv = inventarioRepository.findByLoteIdLoteForUpdate(lote.getIdLote())
                .orElseGet(Inventario::new);

        inv.setLote(lote);
        inv.setStockActual(stock == null ? CERO : stock);
        inv.setActivo(true);
        inv.setFechaActualizacion(LocalDateTime.now());

        inventarioRepository.save(inv);
    }

    @Transactional(readOnly = true)
    public BigDecimal stockDeLote(Long idLote) {

        Inventario inv = inventarioRepository.findByLoteIdLote(idLote)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "El lote #" + idLote + " no tiene inventario registrado"));

        return stockDe(inv);
    }

    @Transactional
    public BigDecimal descontarPorVenta(Lote lote, BigDecimal cantidad) {

        Inventario inv = inventarioRepository.findByLoteIdLoteForUpdate(lote.getIdLote())
                .orElseThrow(() -> new RuntimeException(
                        "El lote no tiene inventario registrado"));

        BigDecimal stock = stockDe(inv);

        if (cantidad == null || cantidad.compareTo(CERO) <= 0) {
            throw new RuntimeException("Cantidad inválida");
        }

        if (cantidad.compareTo(stock) > 0) {
            throw new RuntimeException("No hay suficiente café en el lote");
        }

        BigDecimal nuevoStock = stock.subtract(cantidad);

        inv.setStockActual(nuevoStock);
        inv.setFechaActualizacion(LocalDateTime.now());
        inventarioRepository.save(inv);

        return nuevoStock;
    }

    @Transactional
    public void anularPorCancelacion(Lote lote) {

        inventarioRepository.findByLoteIdLoteForUpdate(lote.getIdLote()).ifPresent(inv -> {
            inv.setStockActual(CERO);
            inv.setActivo(false);
            inv.setFechaActualizacion(LocalDateTime.now());
            inventarioRepository.save(inv);
        });
    }

    // =================================================================
    // APOYO
    // =================================================================

    private InventarioCalidadResumenDTO construirResumenCalidad(
            List<Lote> lotes,
            Map<Long, CalidadLoteDTO> calidades) {

        long buenas = 0;
        long regulares = 0;

        for (Lote lote : lotes) {
            CalidadLoteDTO calidad = calidades.get(lote.getIdLote());
            if (calidad == null || !CalidadService.COMPLETA.equals(calidad.estadoCalidad())) {
                continue;
            }

            if (calidad.calidadFinal() == CalidadCafe.BUENA) {
                buenas++;
            } else if (calidad.calidadFinal() == CalidadCafe.REGULAR) {
                regulares++;
            }
        }

        long total = buenas + regulares;
        List<Long> conteos = List.of(buenas, regulares);
        List<BigDecimal> porcentajes = porcentajesEnteros(conteos, total);

        List<InventarioCalidadItemDTO> items = List.of(
                new InventarioCalidadItemDTO("BUENA", buenas, porcentajes.get(0)),
                new InventarioCalidadItemDTO("REGULAR", regulares, porcentajes.get(1)));

        return new InventarioCalidadResumenDTO(
                "Porcentaje sobre lotes con calidad final evaluada",
                total,
                items);
    }

    private InventarioVariedadResumenDTO construirResumenVariedades(List<VariedadAcumulado> acumulados) {

        Map<VarianteCafe, VariedadResumenBuilder> porVariedad = new LinkedHashMap<>();
        for (VarianteCafe variante : VarianteCafe.values()) {
            porVariedad.put(variante, new VariedadResumenBuilder(variante));
        }

        BigDecimal totalKg = CERO;
        long totalLotes = 0;

        for (VariedadAcumulado acumulado : acumulados) {
            VariedadResumenBuilder builder = porVariedad.get(acumulado.variante());
            if (builder == null) {
                continue;
            }
            builder.numeroLotes++;
            builder.kilogramos = builder.kilogramos.add(stockSeguro(acumulado.stock()));
            totalLotes++;
            totalKg = totalKg.add(stockSeguro(acumulado.stock()));
        }

        List<VariedadResumenBuilder> builders = new ArrayList<>(porVariedad.values());
        List<Long> pesos = builders.stream()
                .map(b -> b.kilogramos.multiply(BigDecimal.valueOf(100)).longValue())
                .collect(Collectors.toList());
        long totalPeso = pesos.stream().mapToLong(Long::longValue).sum();
        List<BigDecimal> porcentajes = porcentajesEnteros(pesos, totalPeso);

        List<InventarioVariedadItemDTO> items = new ArrayList<>();
        for (int i = 0; i < builders.size(); i++) {
            VariedadResumenBuilder b = builders.get(i);
            items.add(new InventarioVariedadItemDTO(
                    b.variante.name(),
                    nombreVariante(b.variante),
                    b.numeroLotes,
                    b.kilogramos,
                    porcentajes.get(i)));
        }

        return new InventarioVariedadResumenDTO(
                "Porcentaje sobre kg registrados en inventario de lotes con variedad asociada",
                totalLotes,
                totalKg,
                items);
    }

    private List<VariedadAcumulado> acumuladosVariedadActuales() {
        Map<Long, Inventario> inventarios = mapaInventarios();
        List<VariedadAcumulado> acumulados = new ArrayList<>();

        for (Lote lote : loteRepository.findAllConDetalle()) {
            if (esCancelado(lote)) {
                continue;
            }

            Inventario inv = inventarios.get(lote.getIdLote());
            if (inv == null || !Boolean.TRUE.equals(inv.getActivo())) {
                continue;
            }

            VarianteCafe variante = lote.getRecepcion() == null ? null : lote.getRecepcion().getVarianteCafe();
            if (variante != null) {
                acumulados.add(new VariedadAcumulado(variante, stockDe(inv)));
            }
        }

        return acumulados;
    }

    private List<BigDecimal> porcentajesEnteros(List<Long> valores, long total) {
        if (total <= 0) {
            return valores.stream().map(v -> BigDecimal.ZERO).collect(Collectors.toList());
        }

        List<BigDecimal> exactos = new ArrayList<>();
        List<Integer> pisos = new ArrayList<>();
        List<BigDecimal> residuos = new ArrayList<>();
        int sumaPisos = 0;

        for (Long valor : valores) {
            BigDecimal exacto = BigDecimal.valueOf(valor)
                    .multiply(BigDecimal.valueOf(100))
                    .divide(BigDecimal.valueOf(total), 6, RoundingMode.HALF_UP);
            exactos.add(exacto);
            int piso = exacto.setScale(0, RoundingMode.DOWN).intValue();
            pisos.add(piso);
            residuos.add(exacto.subtract(BigDecimal.valueOf(piso)));
            sumaPisos += piso;
        }

        int restante = 100 - sumaPisos;
        List<Integer> indices = new ArrayList<>();
        for (int i = 0; i < valores.size(); i++) {
            indices.add(i);
        }
        indices.sort((a, b) -> {
            int cmp = residuos.get(b).compareTo(residuos.get(a));
            if (cmp != 0) return cmp;
            return Long.compare(valores.get(b), valores.get(a));
        });

        for (int i = 0; i < restante && i < indices.size(); i++) {
            int idx = indices.get(i);
            pisos.set(idx, pisos.get(idx) + 1);
        }

        return pisos.stream().map(BigDecimal::valueOf).collect(Collectors.toList());
    }

    private String nombreVariante(VarianteCafe variante) {
        if (variante == null) return null;
        return switch (variante) {
            case ARABICA -> "Arábica";
            case ROBUSTA -> "Robusta";
        };
    }

    private String nombreVarianteEnum(VarianteCafe variante) {
        return variante == null ? null : variante.name();
    }

    private VarianteCafe varianteDe(Lote lote) {
        return lote.getRecepcion() == null ? null : lote.getRecepcion().getVarianteCafe();
    }

    private String nombreProductor(Lote lote) {
        if (lote.getRecepcion() == null || lote.getRecepcion().getProductor() == null) {
            return null;
        }
        var productor = lote.getRecepcion().getProductor();
        String nombre = ((productor.getNombre() == null ? "" : productor.getNombre()) + " "
                + (productor.getApellido() == null ? "" : productor.getApellido())).trim();
        return nombre.isEmpty() ? null : nombre;
    }

    private String nombreCafetal(Lote lote) {
        if (lote.getRecepcion() == null || lote.getRecepcion().getCafetal() == null) {
            return null;
        }
        var cafetal = lote.getRecepcion().getCafetal();
        String parcela = cafetal.getNumParcela() == null ? "" : cafetal.getNumParcela().trim();
        String ubicacion = cafetal.getUbicacion() == null ? "" : cafetal.getUbicacion().trim();
        if (!parcela.isEmpty() && !ubicacion.isEmpty()) {
            return parcela + " - " + ubicacion;
        }
        if (!parcela.isEmpty()) return parcela;
        if (!ubicacion.isEmpty()) return ubicacion;
        return cafetal.getIdCafetal() == null ? null : "Cafetal " + cafetal.getIdCafetal();
    }

    private int ordenEtapa(InventarioCalidadDetalleDTO dto) {
        if (dto.etapaEvaluada() == null) return 99;
        return switch (dto.etapaEvaluada().toUpperCase(Locale.ROOT)) {
            case "CEREZA" -> 1;
            case "PERGAMINO" -> 2;
            case "ORO" -> 3;
            default -> 99;
        };
    }

    private BigDecimal stockSeguro(BigDecimal stock) {
        return stock == null ? CERO : stock;
    }

    private record VariedadAcumulado(VarianteCafe variante, BigDecimal stock) {
    }

    private static class VariedadResumenBuilder {
        private final VarianteCafe variante;
        private long numeroLotes;
        private BigDecimal kilogramos = CERO;

        private VariedadResumenBuilder(VarianteCafe variante) {
            this.variante = variante;
        }
    }

    private Map<Long, Inventario> mapaInventarios() {
        return inventarioRepository.findAllConDetalle().stream()
                .collect(Collectors.toMap(
                        inv -> inv.getLote().getIdLote(),
                        Function.identity(),
                        (a, b) -> a));
    }

    private InventarioItemDTO toItem(
            Lote lote,
            Inventario inv,
            CalidadLoteDTO calidad) {

        Recepcion recepcion = lote.getRecepcion();
        Productor productor = recepcion == null ? null : recepcion.getProductor();
        Cafetal cafetal = recepcion == null ? null : recepcion.getCafetal();

        String estadoStock = calcularEstado(lote, inv);

        return new InventarioItemDTO(
                inv == null ? null : inv.getIdInventario(),
                lote.getIdLote(),
                lote.getEstadoCafe(),
                inv == null ? CERO : stockDe(inv),
                inv == null ? null : inv.getFechaActualizacion(),
                inv != null && Boolean.TRUE.equals(inv.getActivo()),
                estadoStock,
                VENDIBLE.equals(estadoStock),
                productor == null ? null : new ProductorResumenDTO(
                        productor.getIdProductor(), productor.getNombre(), productor.getApellido()),
                cafetal == null ? null : new CafetalResumenDTO(
                        cafetal.getIdCafetal(), cafetal.getNumParcela(), cafetal.getUbicacion()),
                recepcion == null ? null : new RecepcionResumenDTO(
                        recepcion.getIdRecepcion(), recepcion.getFechaHora(),
                        recepcion.getPesoInicial(), recepcion.getEstado(),
                        recepcion.getVarianteCafe()),
                calidad);
    }

    private String calcularEstado(Lote lote, Inventario inv) {

        if (esCancelado(lote)) {
            return CANCELADO;
        }

        if (inv == null) {
            return SIN_INVENTARIO;
        }

        BigDecimal stock = stockDe(inv);

        if (stock.compareTo(CERO) <= 0) {
            return AGOTADO;
        }

        boolean oro = "ORO".equalsIgnoreCase(lote.getEstadoCafe());

        if (oro && Boolean.TRUE.equals(lote.getActivo()) && Boolean.TRUE.equals(inv.getActivo())) {
            return VENDIBLE;
        }

        return EN_PROCESO;
    }

    private boolean coincideEstado(InventarioItemDTO item, String estadoFiltro) {

        if (estadoFiltro.isEmpty() || "TODOS".equals(estadoFiltro)) {
            return true;
        }

        if ("CON_STOCK".equals(estadoFiltro)) {
            return item.stockActual() != null
                    && item.stockActual().compareTo(CERO) > 0
                    && !CANCELADO.equals(item.estadoStock());
        }

        return estadoFiltro.equals(item.estadoStock());
    }

    private boolean coincideTexto(InventarioItemDTO item, String texto) {

        StringBuilder sb = new StringBuilder();
        sb.append(item.idLote()).append(' ');

        if (item.productor() != null) {
            sb.append(item.productor().nombre()).append(' ')
                    .append(item.productor().apellido()).append(' ');
        }

        if (item.cafetal() != null) {
            sb.append(item.cafetal().numParcela()).append(' ')
                    .append(item.cafetal().ubicacion()).append(' ');
        }

        sb.append(item.estadoCafe()).append(' ');

        if (item.recepcion() != null && item.recepcion().varianteCafe() != null) {
            sb.append(item.recepcion().varianteCafe()).append(' ');
        }

        return normalizar(sb.toString()).contains(texto);
    }

    private List<String> alertas(Lote lote, Inventario inv) {

        List<String> alertas = new ArrayList<>();

        if (esCancelado(lote)) {
            alertas.add("La recepción está cancelada. El lote se conserva solo como historial.");
        }

        if (inv == null) {
            alertas.add("El lote no tiene fila de inventario.");
            return alertas;
        }

        if (stockDe(inv).compareTo(CERO) == 0) {
            alertas.add("Stock en cero.");
        }

        if (lote.getPesoActual() != null
                && lote.getPesoActual().compareTo(stockDe(inv)) != 0
                && !esCancelado(lote)) {
            alertas.add("El peso del lote (" + lote.getPesoActual()
                    + " kg) no coincide con el inventario (" + stockDe(inv) + " kg).");
        }

        return alertas;
    }

    private ProcesoHistorialDTO toProceso(Procesos proceso) {

        String empleado = null;

        if (proceso.getEmpleado() != null) {
            empleado = (proceso.getEmpleado().getNombre() + " "
                    + (proceso.getEmpleado().getApellido() == null
                            ? ""
                            : proceso.getEmpleado().getApellido()))
                    .trim();
        }

        return new ProcesoHistorialDTO(
                proceso.getIdProceso(),
                proceso.getTipoProceso(),
                proceso.getPesoResultante(),
                proceso.getFecha(),
                empleado);
    }

    private VentaHistorialDTO toVenta(Venta venta, Long idLote) {

        String comprador = venta.getComprador() == null
                ? null
                : venta.getComprador().getNombreEmpresa();

        BigDecimal cantidad = venta.getDetalles().stream()
                .filter(detalle -> detalle.getLote() != null
                        && idLote.equals(detalle.getLote().getIdLote()))
                .map(detalle -> detalle.getCantidadKg())
                .findFirst()
                .orElse(venta.getCantidadVendida());

        return new VentaHistorialDTO(
                venta.getIdVenta(),
                venta.getFechaVenta(),
                comprador,
                cantidad,
                venta.getPrecioKg());
    }

    private boolean esCancelado(Lote lote) {

        if ("CANCELADO".equalsIgnoreCase(lote.getEstado())) {
            return true;
        }

        return lote.getRecepcion() != null
                && "CANCELADA".equalsIgnoreCase(lote.getRecepcion().getEstado());
    }

    private BigDecimal stockDe(Inventario inv) {
        return inv.getStockActual() == null ? CERO : inv.getStockActual();
    }

    private static String normalizar(String texto) {

        if (texto == null) {
            return "";
        }

        return Normalizer.normalize(texto, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT)
                .trim();
    }
}
