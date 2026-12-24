package br.com.pietroalves.dev.ritmo.spiritual.repository;

import br.com.pietroalves.dev.ritmo.spiritual.model.BibleChapter;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Acesso à tabela {@code bible_chapters}, sempre filtrado pelo dono. */
public interface BibleChapterRepository extends JpaRepository<BibleChapter, UUID> {

    List<BibleChapter> findByUserIdOrderByBookAscChapterAsc(UUID userId);

    /** Marca como lido sem erro se já estiver marcado (dois cliques, duas abas). */
    @Modifying
    @Query(
            value = """
                    insert into bible_chapters (user_id, book, chapter, read_on)
                    values (:#{#read.userId}, :#{#read.book}, :#{#read.chapter}, :#{#read.readOn})
                    on conflict (user_id, book, chapter) do nothing
                    """,
            nativeQuery = true)
    void mark(@Param("read") BibleChapter read);

    long deleteByUserIdAndBookAndChapter(UUID userId, String book, int chapter);

    long deleteByUserIdAndBook(UUID userId, String book);
}
