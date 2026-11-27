
package com.smartbank.smartbank.service;

import com.smartbank.smartbank.entity.Account;
import com.smartbank.smartbank.entity.User;
import com.smartbank.smartbank.repository.AccountRepository;
import com.smartbank.smartbank.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.util.List;

@Service
public class AccountService {

    private final AccountRepository accountRepository;
    private final UserRepository userRepository;

    private final SecureRandom secureRandom = new SecureRandom();

    public AccountService(
            AccountRepository accountRepository,
            UserRepository userRepository) {
        this.accountRepository = accountRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public Account createAccount(String email, String accountType) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found"));

        if (!accountType.equals("SAVINGS")
                && !accountType.equals("CURRENT")) {
            throw new IllegalArgumentException(
                    "Account type must be SAVINGS or CURRENT");
        }

        Account account = new Account();

        account.setAccountNumber(generateAccountNumber());
        account.setAccountType(accountType);
        account.setBalance(BigDecimal.ZERO);
        account.setStatus("ACTIVE");
        account.setUser(user);

        return accountRepository.save(account);
    }

    public List<Account> getMyAccounts(String email) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found"));

        return accountRepository.findByUser(user);
    }

    private String generateAccountNumber() {

        String accountNumber;

        do {
            long number = 1000000000L
                    + secureRandom.nextLong(9000000000L);

            accountNumber = String.valueOf(number);

        } while (accountRepository.existsByAccountNumber(accountNumber));

        return accountNumber;
    }
}
