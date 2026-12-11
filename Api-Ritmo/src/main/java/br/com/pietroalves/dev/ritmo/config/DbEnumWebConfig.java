package br.com.pietroalves.dev.ritmo.config;

import br.com.pietroalves.dev.ritmo.common.DbEnum;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.convert.converter.Converter;
import org.springframework.core.convert.converter.ConverterFactory;
import org.springframework.format.FormatterRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Faz parâmetros de URL como {@code ?status=in_progress} funcionarem com os mesmos valores em
 * minúsculas que o JSON usa. Sem isso o Spring só aceitaria o nome Java ({@code IN_PROGRESS}).
 */
@Configuration
public class DbEnumWebConfig implements WebMvcConfigurer {

    @Override
    public void addFormatters(FormatterRegistry registry) {
        registry.addConverterFactory(new StringToDbEnumConverterFactory());
    }

    /** Converte texto em qualquer enum que implemente {@link DbEnum}. */
    static final class StringToDbEnumConverterFactory implements ConverterFactory<String, DbEnum> {

        @Override
        public <T extends DbEnum> Converter<String, T> getConverter(Class<T> targetType) {
            return source -> {
                String wanted = source.strip();
                for (T constant : targetType.getEnumConstants()) {
                    if (constant.value().equalsIgnoreCase(wanted)) {
                        return constant;
                    }
                }
                throw new IllegalArgumentException("Valor inválido: " + wanted);
            };
        }
    }
}
