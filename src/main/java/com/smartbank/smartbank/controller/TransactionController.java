
package com.smartbank.smartbank.controller;

import com.smartbank.smartbank.dto.TransactionRequest;
import com.smartbank.smartbank.dto.TransactionResponse;
import com.smartbank.smartbank.dto.TransferRequest;
import com.smartbank.smartbank.service.TransactionService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/transactions")
@CrossOrigin(origins = "http://localhost:5173")
public class TransactionController {

    private final TransactionService transactionService;

    public TransactionController(TransactionService transactionService) {
        this.transactionService = transactionService;
    }

    // DEPOSIT
    @PostMapping("/deposit")
    @ResponseStatus(HttpStatus.CREATED)
    public TransactionResponse deposit(
            @Valid @RequestBody TransactionRequest request,
            Authentication authentication) {

        return transactionService.deposit(
                authentication.getName(), request);
    }

    // WITHDRAWAL
    @PostMapping("/withdraw")
    public TransactionResponse withdraw(
            @Valid @RequestBody TransactionRequest request,
            Authentication authentication) {

        return transactionService.withdraw(
                authentication.getName(), request);
    }

    // FUND TRANSFER
    @PostMapping("/transfer")
    public TransactionResponse transfer(
            @Valid @RequestBody TransferRequest request,
            Authentication authentication) {

        return transactionService.transfer(
                authentication.getName(), request);
    }

    // TRANSACTION HISTORY
    @GetMapping("/history/{accountId}")
    public List<TransactionResponse> getTransactionHistory(
            @PathVariable Long accountId,
            Authentication authentication) {

        return transactionService.getTransactionHistory(
                authentication.getName(), accountId);
    }
}
