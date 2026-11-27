
package com.smartbank.smartbank.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record AccountResponse(
        Long id,
        String accountNumber,
        String accountType,
        BigDecimal balance,
        String status,
        LocalDateTime createdAt
) {
}
