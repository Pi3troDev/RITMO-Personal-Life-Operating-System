package br.com.pietroalves.dev.ritmo.dream.service;

import br.com.pietroalves.dev.ritmo.common.image.PhotoProcessor;
import br.com.pietroalves.dev.ritmo.dream.dto.DreamResponse;
import java.util.UUID;
import org.springframework.core.io.InputStreamSource;
import org.springframework.stereotype.Service;

/**
 * O envio de uma foto. Fica fora de {@link DreamService} porque tratar a imagem demora: assim nenhuma
 * transação (nem conexão com o banco) fica presa enquanto isso.
 */
@Service
public class DreamImageService {

    private final DreamService dreams;
    private final PhotoProcessor processor;

    public DreamImageService(DreamService dreams, PhotoProcessor processor) {
        this.dreams = dreams;
        this.processor = processor;
    }

    public DreamResponse upload(UUID userId, UUID dreamId, InputStreamSource file) {
        dreams.requireOwned(userId, dreamId); // antes de gastar memória com o arquivo de quem não pode
        return dreams.storeImage(userId, dreamId, processor.process(file));
    }
}
