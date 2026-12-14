package br.com.pietroalves.dev.ritmo.area.dto;

import br.com.pietroalves.dev.ritmo.area.model.Area;
import java.util.UUID;

/**
 * Área da vida como a API devolve. É um DTO: o cliente nunca vê a entidade do banco.
 *
 * @param id       id
 * @param name     nome
 * @param color    cor
 * @param icon     ícone
 * @param position posição na lista
 */
public record AreaResponse(UUID id, String name, String color, String icon, int position) {

    public static AreaResponse from(Area area) {
        return new AreaResponse(area.getId(), area.getName(), area.getColor(), area.getIcon(), area.getPosition());
    }
}
