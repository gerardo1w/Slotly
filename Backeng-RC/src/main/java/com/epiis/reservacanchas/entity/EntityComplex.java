package com.epiis.reservacanchas.entity;

import com.epiis.reservacanchas.staticdata.EnumComplexStatus;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import java.util.List;

@Getter
@Setter
@Entity
@Table(name = "tcomplex")
public class EntityComplex extends BaseAuditableEntity {

    @Id
    @Column(name = "idComplex")
    private String idComplex;

    @Column(name = "name")
    private String name;

    @Column(name = "address")
    private String address;

    @Column(name = "district")
    private String district;

    @Column(name = "ownerId")
    private String ownerId;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", columnDefinition = "VARCHAR(50)")
    private EnumComplexStatus status;

    @Column(name = "phone")
    private String phone;

    @Column(name = "image", length = 2048)
    private String image;

    @Column(name = "rating")
    private Double rating;

    @Column(name = "reviewsCount")
    private Integer reviewsCount;

    @Column(name = "pitchesCount")
    private Integer pitchesCount;

    @Column(name = "timeRange")
    private String timeRange;

    @Column(name = "active")
    private Boolean active;

    @OneToMany(mappedBy = "parentComplex", cascade = CascadeType.ALL)
    private List<EntityPitch> childPitch;

    public Boolean getActive() {
        return active == null || active;
    }
}
