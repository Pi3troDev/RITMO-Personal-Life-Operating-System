package br.com.pietroalves.dev.ritmo.finance.dto;

import tools.jackson.core.JsonParser;
import tools.jackson.core.JsonToken;
import tools.jackson.databind.DeserializationContext;
import tools.jackson.databind.deser.std.StdScalarDeserializer;

/**
 * Só aceita número inteiro em um campo de centavos. Sem isto, o Jackson cortaria {@code 10.5} para
 * {@code 10} em silêncio.
 */
public class CentsDeserializer extends StdScalarDeserializer<Long> {

    public CentsDeserializer() {
        super(Long.class);
    }

    @Override
    public Long deserialize(JsonParser parser, DeserializationContext context) {
        if (parser.currentToken() != JsonToken.VALUE_NUMBER_INT) {
            return (Long) context.handleUnexpectedToken(getValueType(context), parser);
        }
        return parser.getLongValue();
    }
}
