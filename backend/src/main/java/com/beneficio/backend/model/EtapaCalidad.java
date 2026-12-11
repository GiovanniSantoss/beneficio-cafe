package com.beneficio.backend.model;

/**
 * Etapas físicas del café dentro del lote.
 * El orden define qué etapas ya fueron alcanzadas y cuáles todavía no.
 */
public enum EtapaCalidad {

    CEREZA(0),
    PERGAMINO(1),
    ORO(2);

    private final int orden;

    EtapaCalidad(int orden) {
        this.orden = orden;
    }

    public int getOrden() {
        return orden;
    }

    public boolean yaFueAlcanzadaPor(EtapaCalidad etapaActual) {
        return etapaActual != null && this.orden <= etapaActual.orden;
    }

    public static EtapaCalidad desdeLote(String estadoCafe) {

        if (estadoCafe == null) {
            throw new IllegalArgumentException("El lote no tiene etapa de café");
        }

        try {
            return EtapaCalidad.valueOf(estadoCafe.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new IllegalArgumentException(
                    "Etapa de café no válida en el lote: " + estadoCafe);
        }
    }

    public static EtapaCalidad siguiente(EtapaCalidad actual) {

        if (actual == null) {
            return null;
        }

        return switch (actual) {
            case CEREZA -> PERGAMINO;
            case PERGAMINO -> ORO;
            case ORO -> null;
        };
    }
}
