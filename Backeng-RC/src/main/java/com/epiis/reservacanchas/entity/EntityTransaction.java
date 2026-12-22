package com.epiis.reservacanchas.entity;

import com.epiis.reservacanchas.staticdata.EnumTransactionType;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "ttransaction")
public class EntityTransaction extends BaseAuditableEntity {

    @Id
    @Column(name = "idTransaction")
    private String idTransaction;

    @Column(name = "complexId", nullable = false)
    private String complexId;

    @Enumerated(EnumType.STRING)
    @Column(name = "type", columnDefinition = "VARCHAR(50)")
    private EnumTransactionType type;

    @Column(name = "description")
    private String description;

    @Column(name = "amount")
    private Double amount;

    @Column(name = "date")
    private String date;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "complexId", insertable = false, updatable = false)
    private EntityComplex parentComplex;
}
