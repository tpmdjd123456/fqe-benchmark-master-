package org.backend.repository

import com.fasterxml.jackson.annotation.JsonBackReference
import com.fasterxml.jackson.annotation.JsonManagedReference
import jakarta.persistence.*
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query

@Entity
@Table(name = "Node")
data class NodeEntity(
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    val id: Int = 0,

    var keyword: String,

    @Column(columnDefinition = "TEXT")
    var description: String = "",

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "parent_id")
    @JsonBackReference
    var parent: NodeEntity? = null,

    @OneToMany(mappedBy = "parent", fetch = FetchType.EAGER, cascade = [CascadeType.ALL])
    @JsonManagedReference
    var children: MutableList<NodeEntity> = mutableListOf()

)

interface NodeRepository : JpaRepository<NodeEntity, Int>
