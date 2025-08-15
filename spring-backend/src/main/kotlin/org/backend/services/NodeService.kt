package org.backend.services

import org.springframework.stereotype.Service

@Service
class NodeService(
) {
    data class NodeDTO(
        val id: Int,
        val keyword: String,
        val description: String,
        val parent: ParentNodeDTO?
    )

    data class ParentNodeDTO(
        val id: Int,
        val keyword: String,
        val description: String
    )


    //This code below is just temporary to experiment with the new frontend react tree library

    data class NodeTree(
        val id: Int,
        val keyword: String,
        val description: String,
        val children: MutableList<NodeTree> = mutableListOf()
    )


}
