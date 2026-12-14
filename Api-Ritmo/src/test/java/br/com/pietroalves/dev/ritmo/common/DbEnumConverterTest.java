package br.com.pietroalves.dev.ritmo.common;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import br.com.pietroalves.dev.ritmo.task.model.Priority;
import br.com.pietroalves.dev.ritmo.task.model.PriorityConverter;
import br.com.pietroalves.dev.ritmo.task.model.StatusCategory;
import br.com.pietroalves.dev.ritmo.task.model.StatusCategoryConverter;
import org.junit.jupiter.api.Test;

class DbEnumConverterTest {

    private final StatusCategoryConverter status = new StatusCategoryConverter();
    private final PriorityConverter priority = new PriorityConverter();

    @Test
    void writesLowercaseValuesToTheDatabase() {
        assertThat(status.convertToDatabaseColumn(StatusCategory.IN_PROGRESS)).isEqualTo("in_progress");
        assertThat(priority.convertToDatabaseColumn(Priority.URGENT)).isEqualTo("urgent");
    }

    @Test
    void readsEveryValueBack() {
        for (StatusCategory s : StatusCategory.values()) {
            assertThat(status.convertToEntityAttribute(status.convertToDatabaseColumn(s))).isEqualTo(s);
        }
    }

    @Test
    void handlesNulls() {
        assertThat(status.convertToDatabaseColumn(null)).isNull();
        assertThat(status.convertToEntityAttribute(null)).isNull();
    }

    @Test
    void failsLoudlyOnAnUnknownDatabaseValue() {
        assertThatThrownBy(() -> status.convertToEntityAttribute("invented"))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("invented");
    }
}
