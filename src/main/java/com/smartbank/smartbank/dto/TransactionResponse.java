
package com.smartbank.smartbank.dto;

import com.smartbank.smartbank.enums.TransactionStatus;
import com.smartbank.smartbank.enums.TransactionType;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record TransactionResponse(
        Long id,
        String referenceNumber,
        String accountNumber,
        TransactionType transactionType,
        BigDecimal amount,
        BigDecimal balanceAfter,
        TransactionStatus status,
        String description,
        LocalDateTime createdAt
) {
}
