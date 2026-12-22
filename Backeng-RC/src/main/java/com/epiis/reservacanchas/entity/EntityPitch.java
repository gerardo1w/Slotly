package com.epiis.reservacanchas.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import java.util.List;

@Getter
@Setter
@Entity
@Table(name = "tpitch")
public class EntityPitch extends BaseAuditableEntity {

    @Id
    @Column(name = "idPitch")
    private String idPitch;

    @Column(name = "complexId", nullable = false)
    private String complexId;

    @Column(name = "name")
    private String name;

    @Column(name = "sport")
    private String sport;

    @Column(name = "pricePerHour")
    private Double pricePerHour;

    @Column(name = "image", length = 2048)
    private String image;

    @Column(name = "active")
    private Boolean active;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "complexId", insertable = false, updatable = false)
    private EntityComplex parentComplex;

    @OneToMany(mappedBy = "parentPitch", cascade = CascadeType.ALL)
    private List<EntityBooking> childBooking;
}
