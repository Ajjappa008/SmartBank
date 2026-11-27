
package com.smartbank.smartbank.controller;

import com.smartbank.smartbank.dto.AccountResponse;
import com.smartbank.smartbank.dto.CreateAccountRequest;
import com.smartbank.smartbank.entity.Account;
import com.smartbank.smartbank.service.AccountService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/accounts")
@CrossOrigin(origins = "http://localhost:5173")
public class AccountController {

    private final AccountService accountService;

    public AccountController(AccountService accountService) {
        this.accountService = accountService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AccountResponse createAccount(
            @Valid @RequestBody CreateAccountRequest request,
            Authentication authentication) {

        Account account = accountService.createAccount(
                authentication.getName(),
                request.getAccountType()
        );

        return mapToResponse(account);
    }

    @GetMapping("/my-accounts")
    public List<AccountResponse> getMyAccounts(
            Authentication authentication) {

        return accountService.getMyAccounts(authentication.getName())
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    private AccountResponse mapToResponse(Account account) {
        return new AccountResponse(
                account.getId(),
                account.getAccountNumber(),
                account.getAccountType(),
                account.getBalance(),
                account.getStatus(),
                account.getCreatedAt()
        );
    }
}
