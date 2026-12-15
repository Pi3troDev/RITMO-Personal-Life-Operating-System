package br.com.pietroalves.dev.ritmo.devspace.dto;

import jakarta.validation.Constraint;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import jakarta.validation.Payload;
import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * Texto que o banco consegue guardar sem alterar: sem o caractere nulo (o PostgreSQL recusa) e sem
 * metade de um par substituto Unicode. Sem isso o pedido viraria um erro do servidor.
 */
@Documented
@Target({ElementType.FIELD, ElementType.PARAMETER, ElementType.RECORD_COMPONENT, ElementType.TYPE_USE})
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = StorableText.Validator.class)
public @interface StorableText {

    String message() default "contém caracteres inválidos";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};

    /** A regra em si, usada também na validação do desenho dos quadros. */
    final class Validator implements ConstraintValidator<StorableText, String> {

        @Override
        public boolean isValid(String text, ConstraintValidatorContext context) {
            return accepts(text);
        }

        /** Nulo é aceito: obrigatoriedade é outra regra. */
        public static boolean accepts(String text) {
            return text == null
                    || text.codePoints().noneMatch(
                            c -> c == 0 || c >= Character.MIN_SURROGATE && c <= Character.MAX_SURROGATE);
        }
    }
}
