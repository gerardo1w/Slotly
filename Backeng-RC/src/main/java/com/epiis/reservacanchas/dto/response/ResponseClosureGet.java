package com.epiis.reservacanchas.dto.response;

import com.epiis.reservacanchas.generic.ResponseGeneric;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ResponseClosureGet extends ResponseGeneric {
    private String id;
    private String complexId;
    private String date;
    private Double totalIncomes;
    private Double totalExpenses;
    private Double finalBalance;
    private String closedBy;
}
