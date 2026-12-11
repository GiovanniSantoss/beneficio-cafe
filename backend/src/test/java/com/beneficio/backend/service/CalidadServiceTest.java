package com.beneficio.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import org.junit.jupiter.api.Test;

import com.beneficio.backend.model.CalidadCafe;

class CalidadServiceTest {

    @Test
    void calculaLaMatrizCompleta() {

        assertEquals(CalidadCafe.BUENA, CalidadService.calcularCalidadFinal(
                CalidadCafe.BUENA, CalidadCafe.BUENA, CalidadCafe.BUENA));

        assertEquals(CalidadCafe.REGULAR, CalidadService.calcularCalidadFinal(
                CalidadCafe.BUENA, CalidadCafe.BUENA, CalidadCafe.REGULAR));

        assertEquals(CalidadCafe.BUENA, CalidadService.calcularCalidadFinal(
                CalidadCafe.BUENA, CalidadCafe.REGULAR, CalidadCafe.BUENA));

        assertEquals(CalidadCafe.BUENA, CalidadService.calcularCalidadFinal(
                CalidadCafe.REGULAR, CalidadCafe.BUENA, CalidadCafe.BUENA));

        assertEquals(CalidadCafe.REGULAR, CalidadService.calcularCalidadFinal(
                CalidadCafe.REGULAR, CalidadCafe.REGULAR, CalidadCafe.REGULAR));

        assertEquals(CalidadCafe.REGULAR, CalidadService.calcularCalidadFinal(
                CalidadCafe.BUENA, CalidadCafe.REGULAR, CalidadCafe.REGULAR));

        assertEquals(CalidadCafe.REGULAR, CalidadService.calcularCalidadFinal(
                CalidadCafe.REGULAR, CalidadCafe.BUENA, CalidadCafe.REGULAR));

        assertEquals(CalidadCafe.REGULAR, CalidadService.calcularCalidadFinal(
                CalidadCafe.REGULAR, CalidadCafe.REGULAR, CalidadCafe.BUENA));
    }

    @Test
    void noCalculaCalidadFinalSiFaltaUnaEtapa() {

        assertNull(CalidadService.calcularCalidadFinal(
                CalidadCafe.BUENA, CalidadCafe.BUENA, null));

        assertNull(CalidadService.calcularCalidadFinal(
                null, CalidadCafe.REGULAR, CalidadCafe.BUENA));
    }
}
