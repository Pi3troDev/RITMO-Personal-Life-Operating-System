package br.com.pietroalves.dev.ritmo.common;

import jakarta.persistence.AttributeConverter;

/**
 * Conversor JPA genérico para enums {@link DbEnum}. Cada enum só precisa de uma subclasse vazia,
 * assim a regra de conversão existe em um único lugar (princípio DRY).
 *
 * @param <E> o enum convertido
 */
public abstract class DbEnumConverter<E extends Enum<E> & DbEnum> implements AttributeConverter<E, String> {

    private final Class<E> type;

    protected DbEnumConverter(Class<E> type) {
        this.type = type;
    }

    @Override
    public String convertToDatabaseColumn(E attribute) {
        return attribute == null ? null : attribute.value();
    }

    @Override
    public E convertToEntityAttribute(String dbValue) {
        if (dbValue == null) {
            return null;
        }
        for (E constant : type.getEnumConstants()) {
            if (constant.value().equals(dbValue)) {
                return constant;
            }
        }
        throw new IllegalStateException("Valor desconhecido no banco para " + type.getSimpleName() + ": " + dbValue);
    }
}
