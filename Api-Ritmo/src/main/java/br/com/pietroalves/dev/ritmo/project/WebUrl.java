package br.com.pietroalves.dev.ritmo.project;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;
import jakarta.validation.ReportAsSingleViolation;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * Endereço de site: somente {@code http} ou {@code https}, sem usuário/senha embutidos. Barra links como
 * {@code javascript:...}, que executariam código ao serem clicados na tela.
 */
@Documented
@Target({ElementType.FIELD, ElementType.PARAMETER, ElementType.RECORD_COMPONENT})
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = {})
@ReportAsSingleViolation
@Size(max = 500)
@Pattern(regexp = "https?://[^\\s/?#@]+([/?#]\\S*)?", flags = Pattern.Flag.CASE_INSENSITIVE)
public @interface WebUrl {

    String message() default "Informe um endereço que comece com http:// ou https://";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};
}
