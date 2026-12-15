package br.com.pietroalves.dev.ritmo.english;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

/** Diário de escrita contra o banco de verdade. */
class EnglishEntryApiIT extends EnglishApiTest {

    private String entry(String date, String text) {
        return "{\"date\":\"" + date + "\",\"text\":\"" + text + "\"}";
    }

    @Test
    void theServerCountsTheWords() throws Exception {
        TestSession me = registerUser();

        create(me, ENTRIES, "{\"date\":\"" + today + "\",\"prompt\":\"My day\","
                        + "\"text\":\"  I woke up early.\\nThen\\tI   had coffee.  \"}")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.date").value(today.toString()))
                .andExpect(jsonPath("$.prompt").value("My day"))
                .andExpect(jsonPath("$.text").value("I woke up early.\nThen\tI   had coffee."))
                .andExpect(jsonPath("$.wordCount").value(8))
                .andExpect(jsonPath("$.createdAt").isNotEmpty())
                .andExpect(jsonPath("$.updatedAt").isNotEmpty());
        // Mentir sobre a contagem não funciona: o campo nem é aceito.
        create(me, ENTRIES, "{\"date\":\"" + today + "\",\"text\":\"a b\",\"wordCount\":999}")
                .andExpect(status().isBadRequest());
    }

    @Test
    void editingRecountsTheWordsAndReplacesEverything() throws Exception {
        TestSession me = registerUser();
        String id = idOf(me, ENTRIES, "{\"date\":\"" + today + "\",\"prompt\":\"p\",\"text\":\"one two\"}");

        replace(me, ENTRIES + "/" + id, entry(today.minusDays(1).toString(), "one two three four five"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.date").value(today.minusDays(1).toString()))
                .andExpect(jsonPath("$.prompt").value(""))
                .andExpect(jsonPath("$.wordCount").value(5));
        read(me, ENTRIES).andExpect(jsonPath("$[0].wordCount").value(5));

        remove(me, ENTRIES + "/" + id).andExpect(status().isNoContent());
        read(me, ENTRIES).andExpect(jsonPath("$").isEmpty());
        remove(me, ENTRIES + "/" + id).andExpect(status().isNotFound());
    }

    @Test
    void listsTheMostRecentFirst() throws Exception {
        TestSession me = registerUser();
        String old = idOf(me, ENTRIES, entry(today.minusDays(3).toString(), "old"));
        String recentA = idOf(me, ENTRIES, entry(today.toString(), "recent a"));
        String recentB = idOf(me, ENTRIES, entry(today.toString(), "recent b"));

        read(me, ENTRIES)
                .andExpect(jsonPath("$.length()").value(3))
                .andExpect(jsonPath("$[0].id").value(recentB))
                .andExpect(jsonPath("$[1].id").value(recentA))
                .andExpect(jsonPath("$[2].id").value(old));
    }

    @Test
    void textIsStoredAndReturnedAsPlainData() throws Exception {
        TestSession me = registerUser();
        String html = "<script>alert(1)</script> <b>hi</b> & \\\"quoted\\\"";

        create(me, ENTRIES, entry(today.toString(), html))
                .andExpect(status().isCreated())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.text").value("<script>alert(1)</script> <b>hi</b> & \"quoted\""));
    }

    @Test
    void refusesInvalidEntries() throws Exception {
        TestSession me = registerUser();

        for (String body : new String[] {
                "{\"date\":\"" + today + "\"}",
                entry(today.toString(), ""),
                entry(today.toString(), "   \\n\\t "),
                entry(today.toString(), "a".repeat(4001)),
                entry(today.plusDays(1).toString(), "future"),
                entry("+999999999-01-01", "absurd"),
                entry("1999-01-01", "old"),
                "{\"date\":\"" + today + "\",\"prompt\":\"" + "p".repeat(201) + "\",\"text\":\"a\"}",
                "{\"date\":\"" + today + "\",\"text\":\"a\\u0000b\"}",
                "{\"text\":\"no date\"}",
                "{\"date\":\"" + today + "\",\"text\":\"a\",\"extra\":1}"}) {
            create(me, ENTRIES, body).andExpect(status().isBadRequest());
        }
        assertThat(rows("english_entries", me)).isZero();
    }

    @Test
    void acceptsTheLimits() throws Exception {
        TestSession me = registerUser();

        create(me, ENTRIES, "{\"date\":\"" + today + "\",\"prompt\":\"" + "p".repeat(200) + "\",\"text\":\""
                        + "a".repeat(4000) + "\"}")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.wordCount").value(1));
    }

    @Test
    void stopsAtFourHundredEntries() throws Exception {
        TestSession me = registerUser();
        jdbc.update("""
                insert into english_entries (user_id, day, text, word_count)
                select ?, ?::date, 'text', 1 from generate_series(1, 400)""",
                UUID.fromString(me.userId()), java.sql.Date.valueOf(today));

        create(me, ENTRIES, entry(today.toString(), "one more")).andExpect(status().isConflict());
        assertThat(rows("english_entries", me)).isEqualTo(400);
        String first = JsonPath.read(read(me, ENTRIES).andReturn().getResponse().getContentAsString(), "$[0].id");
        remove(me, ENTRIES + "/" + first).andExpect(status().isNoContent());
        create(me, ENTRIES, entry(today.toString(), "one more")).andExpect(status().isCreated());
    }

    @Test
    void theFutureIsRefusedOnUpdateToo() throws Exception {
        TestSession me = registerUser();
        String id = idOf(me, ENTRIES, entry(today.toString(), "now"));

        replace(me, ENTRIES + "/" + id, entry(today.plusDays(1).toString(), "later"))
                .andExpect(status().isBadRequest());
        read(me, ENTRIES).andExpect(jsonPath("$[0].text").value("now"));
    }

    @Test
    void usersNeverSeeOrTouchEachOthersEntries() throws Exception {
        TestSession me = registerUser();
        TestSession intruder = registerUser();
        String id = idOf(me, ENTRIES, entry(today.toString(), "my secret diary"));

        read(intruder, ENTRIES).andExpect(jsonPath("$").isEmpty());
        replace(intruder, ENTRIES + "/" + id, entry(today.toString(), "hacked")).andExpect(status().isNotFound());
        remove(intruder, ENTRIES + "/" + id).andExpect(status().isNotFound());
        read(me, ENTRIES).andExpect(jsonPath("$[0].text").value("my secret diary"));
    }

    @Test
    void aHugeBodyIsRefusedBeforeBeingParsed() throws Exception {
        TestSession me = registerUser();
        String huge = "{\"date\":\"" + today + "\",\"text\":\"" + "a".repeat(70 * 1024) + "\"}";

        create(me, ENTRIES, huge)
                .andExpect(status().isContentTooLarge())
                .andExpect(jsonPath("$.title").value("Conteúdo grande demais"));
        create(me, CARDS, "{\"kind\":\"word\",\"term\":\"" + "a".repeat(70 * 1024) + "\",\"meaning\":\"m\"}")
                .andExpect(status().isContentTooLarge());
        assertThat(rows("english_entries", me)).isZero();
    }
}
