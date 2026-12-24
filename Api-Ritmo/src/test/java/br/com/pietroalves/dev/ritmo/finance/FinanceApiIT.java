package br.com.pietroalves.dev.ritmo.finance;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.pietroalves.dev.ritmo.support.IntegrationTest;
import com.jayway.jsonpath.JsonPath;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** As Finanças contra o banco de verdade. */
class FinanceApiIT extends IntegrationTest {

    private static final String BASE = "/api/v1/finance";

    /** O fuso padrão das preferências: é nele que o servidor calcula "hoje". */
    private static final LocalDate TODAY = LocalDate.now(ZoneId.of("America/Sao_Paulo"));
    private static final YearMonth MONTH = YearMonth.from(TODAY);
    private static final LocalDate FIRST = MONTH.atDay(1);

    @Autowired
    private JdbcTemplate jdbc;

    private ResultActions send(TestSession user, MockHttpServletRequestBuilder request, String json) throws Exception {
        return mvc.perform(request
                .header(HttpHeaders.AUTHORIZATION, user.bearer())
                .contentType(MediaType.APPLICATION_JSON)
                .content(json));
    }

    private ResultActions call(TestSession user, MockHttpServletRequestBuilder request) throws Exception {
        return mvc.perform(request.header(HttpHeaders.AUTHORIZATION, user.bearer()));
    }

    private static String read(ResultActions result, String path) throws Exception {
        return JsonPath.read(result.andReturn().getResponse().getContentAsString(), path);
    }

    private String created(TestSession user, String resource, String json) throws Exception {
        return read(send(user, post(BASE + resource), json).andExpect(status().isCreated()), "$.id");
    }

    private static String account(String name, String kind, long initial) {
        return "{\"name\":\"%s\",\"kind\":\"%s\",\"initialBalanceCents\":%d}".formatted(name, kind, initial);
    }

    private static String entry(String type, long cents, String account, LocalDate date, String extra) {
        return "{\"type\":\"%s\",\"description\":\"Teste\",\"amountCents\":%d,\"accountId\":\"%s\",\"date\":\"%s\"%s}"
                .formatted(type, cents, account, date, extra);
    }

    private static String fixed(String description, long cents, String account, int day, String extra) {
        String body = "\"description\":\"%s\",\"amountCents\":%d,\"accountId\":\"%s\",\"dayOfMonth\":%d%s}";
        return ("{\"type\":\"expense\"," + body)
                .formatted(description, cents, account, day, extra);
    }

    private static String ref(String field, String id) {
        return ",\"" + field + "\":\"" + id + "\"";
    }

    private String category(TestSession user, String name, String kind) throws Exception {
        List<String> ids = JsonPath.read(
                call(user, get(BASE + "/categories")).andReturn().getResponse().getContentAsString(),
                "$[?(@.name=='%s' && @.kind=='%s')].id".formatted(name, kind));
        return ids.getFirst();
    }

    private int rows(String table, TestSession user) {
        return jdbc.queryForObject(
                "SELECT count(*) FROM " + table + " WHERE user_id = ?",
                Integer.class,
                UUID.fromString(user.userId()));
    }

    @Test
    void newUsersGetTheDefaultCategoriesAndCanKeepTheirOwn() throws Exception {
        TestSession me = registerUser();
        call(me, get(BASE + "/categories"))
                .andExpect(jsonPath("$.length()").value(12))
                .andExpect(jsonPath("$[0].kind").value("income"));

        String pets = created(me, "/categories", "{\"name\":\" Pets \",\"kind\":\"expense\"}");
        send(me, post(BASE + "/categories"), "{\"name\":\"pets\",\"kind\":\"expense\"}")
                .andExpect(status().isConflict());
        // O mesmo nome vale no outro sentido.
        created(me, "/categories", "{\"name\":\"Pets\",\"kind\":\"income\"}");
        send(me, put(BASE + "/categories/" + pets), "{\"name\":\"Animais\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Animais"));
        send(me, put(BASE + "/categories/" + pets), "{\"name\":\"Moradia\"}").andExpect(status().isConflict());

        String bank = created(me, "/accounts", account("Banco", "checking", 0));
        String tx = created(me, "/transactions", entry("expense", 500, bank, TODAY, ref("categoryId", pets)));
        send(me, put(BASE + "/budgets"), budget(pets, MONTH, 1000)).andExpect(status().isOk());

        call(me, delete(BASE + "/categories/" + pets)).andExpect(status().isNoContent());
        call(me, get(BASE + "/transactions"))
                .andExpect(jsonPath("$[0].id").value(tx))
                .andExpect(jsonPath("$[0].categoryId").isEmpty());
        call(me, get(BASE + "/overview"))
                .andExpect(jsonPath("$.budgets.length()").value(0))
                .andExpect(jsonPath("$.expensesByCategory[0].name").value("Sem categoria"));
    }

    private static String budget(String category, YearMonth month, long cents) {
        return "{\"categoryId\":\"%s\",\"month\":\"%s\",\"limitCents\":%d}".formatted(category, month, cents);
    }

    @Test
    void balancesComeFromTheTransactionsAndTransfersAreNeitherIncomeNorExpense() throws Exception {
        TestSession me = registerUser();
        String bank = created(me, "/accounts", account("Banco", "checking", 10_000));
        String reserve = created(me, "/accounts", account("Reserva", "reserve", 0));
        String food = category(me, "Alimentação", "expense");
        String salary = category(me, "Salário", "income");

        created(me, "/transactions", entry("income", 500_000, bank, FIRST, ref("categoryId", salary)));
        String market = created(me, "/transactions", entry("expense", 12_345, bank, FIRST, ref("categoryId", food)));
        created(me, "/transactions", entry("expense", 55, bank, TODAY, ""));
        created(me, "/transactions", entry("transfer", 100_000, bank, TODAY, ref("toAccountId", reserve)));
        created(me, "/transactions", entry("expense", 1_000, bank, FIRST.minusMonths(1), ""));

        call(me, get(BASE + "/accounts"))
                .andExpect(jsonPath("$[0].balanceCents").value(10_000 + 500_000 - 12_345 - 55 - 100_000 - 1_000))
                .andExpect(jsonPath("$[0].isReserved").value(false))
                .andExpect(jsonPath("$[1].balanceCents").value(100_000))
                .andExpect(jsonPath("$[1].isReserved").value(true));

        send(me, put(BASE + "/budgets"), budget(food, MONTH, 20_000))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.spentCents").value(12_345));
        send(me, put(BASE + "/budgets"), budget(food, MONTH, 30_000)).andExpect(jsonPath("$.limitCents").value(30_000));

        call(me, get(BASE + "/overview").param("month", MONTH.toString()))
                .andExpect(jsonPath("$.totalCents").value(496_600))
                .andExpect(jsonPath("$.availableCents").value(396_600))
                .andExpect(jsonPath("$.reservedCents").value(100_000))
                .andExpect(jsonPath("$.investedCents").value(0))
                .andExpect(jsonPath("$.openingBalanceCents").value(9_000))
                .andExpect(jsonPath("$.incomeCents").value(500_000))
                .andExpect(jsonPath("$.expenseCents").value(12_400))
                .andExpect(jsonPath("$.expensesByCategory[0].name").value("Alimentação"))
                .andExpect(jsonPath("$.expensesByCategory[1].amountCents").value(55))
                .andExpect(jsonPath("$.monthly.length()").value(6))
                .andExpect(jsonPath("$.monthly[4].expenseCents").value(1_000))
                .andExpect(jsonPath("$.monthly[5].incomeCents").value(500_000))
                .andExpect(jsonPath("$.budgets[0].spentCents").value(12_345));

        // Filtros.
        call(me, get(BASE + "/transactions")).andExpect(jsonPath("$.length()").value(4));
        call(me, get(BASE + "/transactions").param("month", MONTH.minusMonths(1).toString()))
                .andExpect(jsonPath("$.length()").value(1));
        call(me, get(BASE + "/transactions").param("accountId", reserve))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].type").value("transfer"));
        call(me, get(BASE + "/transactions").param("categoryId", food))
                .andExpect(jsonPath("$[0].id").value(market));
        call(me, get(BASE + "/transactions").param("type", "expense")).andExpect(jsonPath("$.length()").value(2));

        // Editar e excluir refazem o saldo.
        send(me, put(BASE + "/transactions/" + market), entry("expense", 2_345, bank, FIRST, ""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.amountCents").value(2_345))
                .andExpect(jsonPath("$.categoryId").isEmpty());
        call(me, delete(BASE + "/transactions/" + market)).andExpect(status().isNoContent());
        call(me, get(BASE + "/overview")).andExpect(jsonPath("$.expenseCents").value(55));

        call(me, delete(BASE + "/budgets/" + food).param("month", MONTH.toString()))
                .andExpect(status().isNoContent());
        call(me, delete(BASE + "/budgets/" + food).param("month", MONTH.toString()))
                .andExpect(status().isNotFound());
    }

    @Test
    void anAccountWithHistoryIsArchivedInsteadOfDeleted() throws Exception {
        TestSession me = registerUser();
        String bank = created(me, "/accounts", account("Banco", "checking", 0));
        String cash = created(me, "/accounts", account("Carteira", "cash", 0));
        String tx = created(me, "/transactions", entry("expense", 100, bank, TODAY, ""));

        call(me, delete(BASE + "/accounts/" + bank)).andExpect(status().isConflict());
        send(me, put(BASE + "/accounts/" + bank), "{\"name\":\"Antiga\",\"kind\":\"checking\",\"archived\":true}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.archived").value(true))
                .andExpect(jsonPath("$.balanceCents").value(-100));
        send(me, post(BASE + "/transactions"), entry("expense", 100, bank, TODAY, ""))
                .andExpect(status().isBadRequest());
        send(me, post(BASE + "/transactions"), entry("transfer", 100, cash, TODAY, ref("toAccountId", bank)))
                .andExpect(status().isBadRequest());
        // O lançamento antigo continua editável.
        send(me, put(BASE + "/transactions/" + tx), entry("expense", 200, bank, TODAY, ""))
                .andExpect(status().isOk());

        call(me, delete(BASE + "/accounts/" + cash)).andExpect(status().isNoContent());
    }

    @Test
    void investmentsKeepWhatWasAppliedAndTheInformedValue() throws Exception {
        TestSession me = registerUser();
        String bank = created(me, "/accounts", account("Banco", "checking", 100_000));
        String bonds = created(me, "/accounts", account("Tesouro", "investment", 0));
        created(me, "/transactions", entry("transfer", 50_000, bank, TODAY, ref("toAccountId", bonds)));

        send(me, put(BASE + "/accounts/" + bonds + "/value"), "{\"currentValueCents\":55000}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.balanceCents").value(50_000))
                .andExpect(jsonPath("$.currentValueCents").value(55_000))
                .andExpect(jsonPath("$.valuedOn").value(TODAY.toString()));
        // Aporte e resgate depois de informar mudam o valor atual junto.
        created(me, "/transactions", entry("transfer", 10_000, bank, TODAY, ref("toAccountId", bonds)));
        created(me, "/transactions", entry("transfer", 5_000, bonds, TODAY, ref("toAccountId", bank)));

        call(me, get(BASE + "/overview"))
                .andExpect(jsonPath("$.investedCents").value(60_000))
                .andExpect(jsonPath("$.availableCents").value(45_000))
                .andExpect(jsonPath("$.totalCents").value(105_000));
        send(me, put(BASE + "/accounts/" + bank + "/value"), "{\"currentValueCents\":1}")
                .andExpect(status().isBadRequest());
    }

    @Test
    void goalsFollowTheLinkedReserveOrTheInformedAmount() throws Exception {
        TestSession me = registerUser();
        String bank = created(me, "/accounts", account("Banco", "checking", 0));
        String reserve = created(me, "/accounts", account("Viagem", "reserve", 25_000));
        String deadline = TODAY.plusMonths(2).toString();

        String trip = created(me, "/goals", "{\"name\":\"Viagem\",\"targetCents\":100000,\"accountId\":\"" + reserve
                + "\",\"targetDate\":\"" + deadline + "\",\"savedCents\":99}");
        String laptop = created(me, "/goals", "{\"name\":\"Notebook\",\"targetCents\":400000,\"savedCents\":100000}");
        call(me, get(BASE + "/goals"))
                .andExpect(jsonPath("$[0].savedCents").value(25_000))
                .andExpect(jsonPath("$[0].progress").value(25))
                .andExpect(jsonPath("$[0].remainingCents").value(75_000))
                .andExpect(jsonPath("$[0].monthlyNeededCents").value(25_000))
                .andExpect(jsonPath("$[1].savedCents").value(100_000))
                .andExpect(jsonPath("$[1].monthlyNeededCents").isEmpty());

        send(me, post(BASE + "/goals"), "{\"name\":\"Outra\",\"targetCents\":1,\"accountId\":\"" + reserve + "\"}")
                .andExpect(status().isConflict());
        send(me, post(BASE + "/goals"), "{\"name\":\"Outra\",\"targetCents\":1,\"accountId\":\"" + bank + "\"}")
                .andExpect(status().isBadRequest());
        send(me, post(BASE + "/goals"), "{\"name\":\"Outra\",\"targetCents\":1,\"targetDate\":\"1999-01-01\"}")
                .andExpect(status().isBadRequest());
        send(me, put(BASE + "/accounts/" + reserve), account("Viagem", "checking", 0))
                .andExpect(status().isConflict());

        send(me, put(BASE + "/goals/" + laptop), "{\"name\":\"Notebook novo\",\"targetCents\":100000,"
                        + "\"savedCents\":100000}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.progress").value(100));
        call(me, delete(BASE + "/goals/" + trip)).andExpect(status().isNoContent());
        call(me, get(BASE + "/goals")).andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void fixedExpensesAreLaunchedOncePerMonth() throws Exception {
        TestSession me = registerUser();
        String bank = created(me, "/accounts", account("Banco", "checking", 0));
        String home = category(me, "Moradia", "expense");
        String rent = created(me, "/recurrences", fixed("Aluguel", 150_000, bank, 1, ref("categoryId", home)));

        call(me, get(BASE + "/recurrences"))
                .andExpect(jsonPath("$[0].dueDate").value(FIRST.toString()))
                .andExpect(jsonPath("$[0].transactionId").isEmpty());
        // Antes de existir e no futuro não lança.
        send(me, post(BASE + "/recurrences/" + rent + "/launch"), month(MONTH.minusMonths(1)))
                .andExpect(status().isBadRequest());
        send(me, post(BASE + "/recurrences/" + rent + "/launch"), month(MONTH.plusMonths(1)))
                .andExpect(status().isBadRequest());

        String tx = read(send(me, post(BASE + "/recurrences/" + rent + "/launch"), month(MONTH))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.date").value(FIRST.toString()))
                .andExpect(jsonPath("$.categoryId").value(home)), "$.id");
        send(me, post(BASE + "/recurrences/" + rent + "/launch"), month(MONTH)).andExpect(status().isConflict());
        call(me, get(BASE + "/recurrences")).andExpect(jsonPath("$[0].transactionId").value(tx));
        send(me, put(BASE + "/recurrences/" + rent), fixed("Aluguel novo", 160_000, bank, 31, ""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.transactionId").value(tx))
                .andExpect(jsonPath("$.amountCents").value(160_000));

        // Apagar o lançamento libera o mês; apagar a conta fixa mantém o lançamento.
        call(me, delete(BASE + "/transactions/" + tx)).andExpect(status().isNoContent());
        send(me, post(BASE + "/recurrences/" + rent + "/launch"), month(MONTH))
                .andExpect(status().isCreated())
                // Vence no fim do mês: paga antes, a data é a de hoje.
                .andExpect(jsonPath("$.date").value(TODAY.toString()));
        send(me, put(BASE + "/recurrences/" + rent), fixed("Aluguel", 1, bank, 1, ",\"active\":false"))
                .andExpect(jsonPath("$.dueDate").isEmpty());
        call(me, delete(BASE + "/accounts/" + bank)).andExpect(status().isConflict());
        call(me, delete(BASE + "/recurrences/" + rent)).andExpect(status().isNoContent());
        call(me, get(BASE + "/transactions")).andExpect(jsonPath("$.length()").value(1));
    }

    private static String month(YearMonth month) {
        return "{\"month\":\"" + month + "\"}";
    }

    @Test
    void refusesInvalidData() throws Exception {
        TestSession me = registerUser();
        String bank = created(me, "/accounts", account("Banco", "checking", 0));
        String salary = category(me, "Salário", "income");
        String url = BASE + "/transactions";

        // Dinheiro é inteiro: decimal, texto, zero, negativo e exagero são recusados.
        for (String amount : List.of("10.5", "10.0", "\"10\"", "0", "-1", "100000000001", "null", "1e3")) {
            send(me, post(url), entry("expense", 1, bank, TODAY, "").replace(":1,", ":" + amount + ","))
                    .andExpect(status().isBadRequest());
        }
        send(me, post(url), entry("expense", 1, bank, TODAY.plusDays(1), "")).andExpect(status().isBadRequest());
        send(me, post(url), entry("expense", 1, bank, LocalDate.of(1999, 12, 31), ""))
                .andExpect(status().isBadRequest());
        send(me, post(url), entry("expense", 1, bank, TODAY, ref("categoryId", salary)))
                .andExpect(status().isBadRequest());
        send(me, post(url), entry("transfer", 1, bank, TODAY, "")).andExpect(status().isBadRequest());
        send(me, post(url), entry("transfer", 1, bank, TODAY, ref("toAccountId", bank)))
                .andExpect(status().isBadRequest());
        String other = created(me, "/accounts", account("Outra", "cash", 0));
        send(me, post(url), entry("transfer", 1, bank, TODAY, ref("toAccountId", other) + ref("categoryId", salary)))
                .andExpect(status().isBadRequest());
        send(me, post(url), entry("income", 1, bank, TODAY, ref("toAccountId", other)))
                .andExpect(status().isBadRequest());
        send(me, post(url), entry("expense", 1, bank, TODAY, ",\"userId\":\"x\"")).andExpect(status().isBadRequest());

        call(me, get(url).param("month", "2026-13")).andExpect(status().isBadRequest());
        call(me, get(url).param("month", "ontem")).andExpect(status().isBadRequest());
        call(me, get(url).param("type", "outro")).andExpect(status().isBadRequest());
        call(me, get(BASE + "/overview").param("month", "1900-01")).andExpect(status().isBadRequest());
        send(me, post(BASE + "/accounts"), "{\"name\":\" \",\"kind\":\"cash\"}").andExpect(status().isBadRequest());
        send(me, post(BASE + "/accounts"), "{\"name\":\"A\",\"kind\":\"cartao\"}").andExpect(status().isBadRequest());
        send(me, put(BASE + "/budgets"), budget(salary, MONTH, 1)).andExpect(status().isBadRequest());
        send(me, post(BASE + "/recurrences"), fixed("X", 1, bank, 32, "")).andExpect(status().isBadRequest());
        send(me, post(BASE + "/recurrences"), fixed("X", 1, bank, 1, "").replace("expense", "transfer"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void whatBelongsToAnotherPersonDoesNotExist() throws Exception {
        TestSession owner = registerUser();
        TestSession me = registerUser();
        String theirs = created(owner, "/accounts", account("Deles", "reserve", 500));
        String theirCategory = category(owner, "Moradia", "expense");
        String theirTx = created(owner, "/transactions", entry("expense", 100, theirs, TODAY, ""));
        String theirRecurrence = created(owner, "/recurrences", fixed("Deles", 100, theirs, 1, ""));
        String theirGoal = created(owner, "/goals", "{\"name\":\"Deles\",\"targetCents\":100}");
        send(owner, put(BASE + "/budgets"), budget(theirCategory, MONTH, 100)).andExpect(status().isOk());

        String mine = created(me, "/accounts", account("Minha", "checking", 0));
        String myTx = created(me, "/transactions", entry("expense", 1, mine, TODAY, ""));
        String myRecurrence = created(me, "/recurrences", fixed("Minha", 1, mine, 1, ""));
        String myGoal = created(me, "/goals", "{\"name\":\"Minha\",\"targetCents\":1}");

        List<ResultActions> attempts = List.of(
                send(me, put(BASE + "/accounts/" + theirs), account("X", "cash", 0)),
                send(me, put(BASE + "/accounts/" + theirs + "/value"), "{\"currentValueCents\":1}"),
                call(me, delete(BASE + "/accounts/" + theirs)),
                send(me, put(BASE + "/categories/" + theirCategory), "{\"name\":\"X\"}"),
                call(me, delete(BASE + "/categories/" + theirCategory)),
                call(me, get(BASE + "/transactions").param("accountId", theirs)),
                call(me, get(BASE + "/transactions").param("categoryId", theirCategory)),
                send(me, post(BASE + "/transactions"), entry("expense", 1, theirs, TODAY, "")),
                send(me, post(BASE + "/transactions"),
                        entry("transfer", 1, mine, TODAY, ref("toAccountId", theirs))),
                send(me, post(BASE + "/transactions"),
                        entry("expense", 1, mine, TODAY, ref("categoryId", theirCategory))),
                send(me, put(BASE + "/transactions/" + theirTx), entry("expense", 1, mine, TODAY, "")),
                send(me, put(BASE + "/transactions/" + myTx), entry("expense", 1, theirs, TODAY, "")),
                call(me, delete(BASE + "/transactions/" + theirTx)),
                send(me, put(BASE + "/budgets"), budget(theirCategory, MONTH, 1)),
                call(me, delete(BASE + "/budgets/" + theirCategory).param("month", MONTH.toString())),
                send(me, post(BASE + "/recurrences"), fixed("X", 1, theirs, 1, "")),
                send(me, post(BASE + "/recurrences"), fixed("X", 1, mine, 1, ref("categoryId", theirCategory))),
                send(me, put(BASE + "/recurrences/" + theirRecurrence), fixed("X", 1, mine, 1, "")),
                send(me, put(BASE + "/recurrences/" + myRecurrence), fixed("X", 1, theirs, 1, "")),
                send(me, post(BASE + "/recurrences/" + theirRecurrence + "/launch"), month(MONTH)),
                call(me, delete(BASE + "/recurrences/" + theirRecurrence)),
                send(me, post(BASE + "/goals"),
                        "{\"name\":\"X\",\"targetCents\":1,\"accountId\":\"" + theirs + "\"}"),
                send(me, put(BASE + "/goals/" + theirGoal), "{\"name\":\"X\",\"targetCents\":1}"),
                send(me, put(BASE + "/goals/" + myGoal),
                        "{\"name\":\"X\",\"targetCents\":1,\"accountId\":\"" + theirs + "\"}"),
                call(me, delete(BASE + "/goals/" + theirGoal)));
        for (ResultActions attempt : attempts) {
            attempt.andExpect(status().isNotFound());
        }

        // As listas e a visão geral só mostram o que é meu.
        call(me, get(BASE + "/accounts")).andExpect(jsonPath("$.length()").value(1));
        call(me, get(BASE + "/transactions")).andExpect(jsonPath("$.length()").value(1));
        call(me, get(BASE + "/recurrences")).andExpect(jsonPath("$.length()").value(1));
        call(me, get(BASE + "/goals")).andExpect(jsonPath("$.length()").value(1));
        call(me, get(BASE + "/overview"))
                .andExpect(jsonPath("$.totalCents").value(-1))
                .andExpect(jsonPath("$.expenseCents").value(1))
                .andExpect(jsonPath("$.budgets.length()").value(0));
        call(owner, get(BASE + "/accounts")).andExpect(jsonPath("$[0].balanceCents").value(400));

        mvc.perform(get(BASE + "/overview")).andExpect(status().isUnauthorized());
    }

    @Test
    void deletingTheUserAccountErasesEverything() throws Exception {
        TestSession me = registerUser();
        String bank = created(me, "/accounts", account("Banco", "checking", 0));
        String reserve = created(me, "/accounts", account("Reserva", "reserve", 0));
        String home = category(me, "Moradia", "expense");
        String rent = created(me, "/recurrences", fixed("Aluguel", 1, bank, 1, ref("categoryId", home)));
        send(me, post(BASE + "/recurrences/" + rent + "/launch"), month(MONTH)).andExpect(status().isCreated());
        created(me, "/transactions", entry("transfer", 1, bank, TODAY, ref("toAccountId", reserve)));
        created(me, "/goals", "{\"name\":\"Meta\",\"targetCents\":1,\"accountId\":\"" + reserve + "\"}");
        send(me, put(BASE + "/budgets"), budget(home, MONTH, 1)).andExpect(status().isOk());

        send(me, delete("/api/v1/users/me"), "{\"password\":\"" + PASSWORD + "\"}").andExpect(status().isNoContent());

        for (String table : List.of(
                "finance_accounts", "finance_categories", "finance_transactions",
                "finance_budgets", "finance_recurrences", "finance_goals")) {
            assertThat(rows(table, me)).as(table).isZero();
        }
    }
}
