package org.backend.utils

import org.backend.repository.NodeEntity
import org.backend.services.NodeService

object NodeMapper {
    fun toDTO(nodeEntity: NodeEntity): NodeService.NodeDTO {
        return NodeService.NodeDTO(
            id = nodeEntity.id,
            keyword = nodeEntity.keyword,
            description = nodeEntity.description,
            parent = nodeEntity.parent?.let { NodeService.ParentNodeDTO(it.id, it.keyword, it.description)
            }
        )
    }

    fun toDTOList(nodes: List<NodeEntity>): List<NodeService.NodeDTO> {
        return nodes.map { toDTO(it) }
    }
}