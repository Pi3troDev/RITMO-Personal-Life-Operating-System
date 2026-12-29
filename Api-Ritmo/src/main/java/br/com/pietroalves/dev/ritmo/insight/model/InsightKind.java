package br.com.pietroalves.dev.ritmo.insight.model;

import com.fasterxml.jackson.annotation.JsonValue;
import java.util.Locale;

/** Os padrões que o RITMO sabe calcular, na ordem em que aparecem na tela. */
public enum InsightKind {
    WEEKDAY_TASKS("Dia da semana das conclusões", "/tarefas"),
    HABIT_TREND("Tendência dos hábitos", "/habitos"),
    SLEEP_MOOD("Sono e humor", "/saude"),
    AREA_TIME("Tempo na agenda por área", "/agenda"),
    CATEGORY_SPENDING("Gastos por categoria", "/financas"),
    STUDY_RHYTHM("Ritmo de estudo", "/estudos"),
    READING_RHYTHM("Ritmo de leitura", "/leitura");

    private final String title;
    private final String link;

    InsightKind(String title, String link) {
        this.title = title;
        this.link = link;
    }

    /** Título curto do cartão. */
    public String title() {
        return title;
    }

    /** Tela do app onde os registros desse padrão são feitos. */
    public String link() {
        return link;
    }

    /** O nome usado no JSON. */
    @JsonValue
    public String value() {
        return name().toLowerCase(Locale.ROOT);
    }
}
