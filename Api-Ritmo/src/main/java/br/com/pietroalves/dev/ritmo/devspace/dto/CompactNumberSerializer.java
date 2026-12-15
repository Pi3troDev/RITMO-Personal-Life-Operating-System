package br.com.pietroalves.dev.ritmo.devspace.dto;

import tools.jackson.core.JsonGenerator;
import tools.jackson.databind.SerializationContext;
import tools.jackson.databind.ValueSerializer;

/**
 * Escreve {@code 200} em vez de {@code 200.0}, como o navegador faz. Assim o tamanho do desenho medido
 * aqui é o mesmo que a tela mede antes de salvar.
 */
public class CompactNumberSerializer extends ValueSerializer<Double> {

    @Override
    public void serialize(Double value, JsonGenerator generator, SerializationContext context) {
        if (value == Math.rint(value) && Math.abs(value) <= Integer.MAX_VALUE) {
            generator.writeNumber(value.intValue());
        } else {
            generator.writeNumber(value.doubleValue());
        }
    }
}
