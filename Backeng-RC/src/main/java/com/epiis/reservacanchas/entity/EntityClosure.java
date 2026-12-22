package com.epiis.reservacanchas.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "tclosure")
public class EntityClosure extends BaseAuditableEntity {

    @Id
    @Column(name = "idClosure")
    private String idClosure;

    @Column(name = "complexId", nullable = false)
    private String complexId;

    @Column(name = "date")
    private String date; // format: YYYY-MM-DD

    @Column(name = "totalIncomes")
    private Double totalIncomes;

    @Column(name = "totalExpenses")
    private Double totalExpenses;

    @Column(name = "finalBalance")
    private Double finalBalance;

    @Column(name = "closedBy")
    private String closedBy;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "complexId", insertable = false, updatable = false)
    private EntityComplex parentComplex;
}
