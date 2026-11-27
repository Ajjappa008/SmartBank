
package com.smartbank.smartbank.service;

import com.smartbank.smartbank.dto.TransactionResponse;
import com.smartbank.smartbank.dto.TransactionRequest;
import com.smartbank.smartbank.dto.TransferRequest;

import com.smartbank.smartbank.entity.Account;
import com.smartbank.smartbank.entity.BankTransaction;
import com.smartbank.smartbank.entity.User;

import com.smartbank.smartbank.enums.TransactionStatus;
import com.smartbank.smartbank.enums.TransactionType;

import com.smartbank.smartbank.repository.AccountRepository;
import com.smartbank.smartbank.repository.BankTransactionRepository;
import com.smartbank.smartbank.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@Service
public class TransactionService {

    private final AccountRepository accountRepository;
    private final BankTransactionRepository transactionRepository;
    private final UserRepository userRepository;

    public TransactionService(
            AccountRepository accountRepository,
            BankTransactionRepository transactionRepository,
            UserRepository userRepository) {

        this.accountRepository = accountRepository;
        this.transactionRepository = transactionRepository;
        this.userRepository = userRepository;
    }

    // ================= DEPOSIT =================

    @Transactional
    public TransactionResponse deposit(
            String email,
            TransactionRequest request) {

        Account account = getAccountForCustomer(
                email, request.getAccountId());

        validateAmount(request.getAmount());
        validateAccountStatus(account);

        BigDecimal newBalance =
                account.getBalance().add(request.getAmount());

        account.setBalance(newBalance);

        return saveTransaction(
                account,
                TransactionType.DEPOSIT,
                request,
                newBalance
        );
    }

    // ================= WITHDRAWAL =================

    @Transactional
    public TransactionResponse withdraw(
            String email,
            TransactionRequest request) {

        Account account = getAccountForCustomer(
                email, request.getAccountId());

        validateAmount(request.getAmount());
        validateAccountStatus(account);

        if (account.getBalance().compareTo(request.getAmount()) < 0) {
            throw new IllegalArgumentException(
                    "Insufficient account balance");
        }

        BigDecimal newBalance =
                account.getBalance().subtract(request.getAmount());

        account.setBalance(newBalance);

        return saveTransaction(
                account,
                TransactionType.WITHDRAWAL,
                request,
                newBalance
        );
    }

    // ================= FUND TRANSFER =================

    @Transactional
    public TransactionResponse transfer(
            String email,
            TransferRequest request) {

        validateAmount(request.getAmount());

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found"));

        Account sourceSnapshot = accountRepository
                .findById(request.getFromAccountId())
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Source account not found"));

        Account destinationSnapshot = accountRepository
                .findByAccountNumber(request.getToAccountNumber())
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Recipient account not found"));

        if (sourceSnapshot.getId().equals(destinationSnapshot.getId())) {
            throw new IllegalArgumentException(
                    "Cannot transfer to the same account");
        }

        // Lock both accounts in a consistent order.
        Long firstId = Math.min(
                sourceSnapshot.getId(),
                destinationSnapshot.getId());

        Long secondId = Math.max(
                sourceSnapshot.getId(),
                destinationSnapshot.getId());

        Account firstAccount = accountRepository
                .findByIdForUpdate(firstId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Account not found"));

        Account secondAccount = accountRepository
                .findByIdForUpdate(secondId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Account not found"));

        Account source = sourceSnapshot.getId().equals(firstId)
                ? firstAccount : secondAccount;

        Account destination = destinationSnapshot.getId().equals(firstId)
                ? firstAccount : secondAccount;

        // Check sender ownership.
        if (!source.getUser().getId().equals(user.getId())) {
            throw new IllegalArgumentException(
                    "You are not authorized to access this account");
        }

        validateAccountStatus(source);
        validateAccountStatus(destination);

        // Check sufficient balance.
        if (source.getBalance().compareTo(request.getAmount()) < 0) {
            throw new IllegalArgumentException(
                    "Insufficient account balance");
        }

        // Calculate new balances.
        BigDecimal senderBalance =
                source.getBalance().subtract(request.getAmount());

        BigDecimal receiverBalance =
                destination.getBalance().add(request.getAmount());

        // Update both accounts.
        source.setBalance(senderBalance);
        destination.setBalance(receiverBalance);

        // Record sender transaction.
        BankTransaction senderTransaction =
                createTransferTransaction(
                        source,
                        request.getAmount(),
                        senderBalance,
                        "Transfer sent to "
                                + destination.getAccountNumber()
                );

        transactionRepository.save(senderTransaction);

        // Record recipient transaction.
        BankTransaction receiverTransaction =
                createTransferTransaction(
                        destination,
                        request.getAmount(),
                        receiverBalance,
                        "Transfer received from "
                                + source.getAccountNumber()
                );

        transactionRepository.save(receiverTransaction);

        return mapToResponse(senderTransaction);
    }

    // ================= TRANSACTION HISTORY =================

    @Transactional(readOnly = true)
    public List<TransactionResponse> getTransactionHistory(
            String email,
            Long accountId) {

        Account account = getAccountForCustomer(email, accountId);

        return transactionRepository
                .findByAccountOrderByCreatedAtDesc(account)
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    // ================= ACCOUNT VALIDATION =================

    private Account getAccountForCustomer(
            String email,
            Long accountId) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found"));

        Account account = accountRepository.findByIdForUpdate(accountId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Account not found"));

        if (!account.getUser().getId().equals(user.getId())) {
            throw new IllegalArgumentException(
                    "You are not authorized to access this account");
        }

        return account;
    }

    private void validateAmount(BigDecimal amount) {

        if (amount == null ||
                amount.compareTo(BigDecimal.ZERO) <= 0) {

            throw new IllegalArgumentException(
                    "Amount must be greater than zero");
        }

        if (amount.stripTrailingZeros().scale() > 2) {
            throw new IllegalArgumentException(
                    "Amount cannot have more than two decimal places");
        }
    }

    private void validateAccountStatus(Account account) {

        if (!"ACTIVE".equals(account.getStatus())) {
            throw new IllegalArgumentException(
                    "Account is not active");
        }
    }

    // ================= SAVE TRANSACTION =================

    private TransactionResponse saveTransaction(
            Account account,
            TransactionType type,
            TransactionRequest request,
            BigDecimal newBalance) {

        BankTransaction transaction = new BankTransaction();

        transaction.setReferenceNumber(
                "TXN" + UUID.randomUUID().toString().replace("-", "")
        );

        transaction.setAccount(account);
        transaction.setTransactionType(type);
        transaction.setAmount(request.getAmount());
        transaction.setBalanceAfter(newBalance);
        transaction.setStatus(TransactionStatus.SUCCESS);
        transaction.setDescription(request.getDescription());

        BankTransaction saved =
                transactionRepository.save(transaction);

        return mapToResponse(saved);
    }

    // ================= TRANSFER TRANSACTION HELPER =================

    private BankTransaction createTransferTransaction(
            Account account,
            BigDecimal amount,
            BigDecimal balanceAfter,
            String description) {

        BankTransaction transaction = new BankTransaction();

        transaction.setReferenceNumber(
                "TXN" + UUID.randomUUID().toString().replace("-", "")
        );

        transaction.setAccount(account);
        transaction.setTransactionType(TransactionType.TRANSFER);
        transaction.setAmount(amount);
        transaction.setBalanceAfter(balanceAfter);
        transaction.setStatus(TransactionStatus.SUCCESS);
        transaction.setDescription(description);

        return transaction;
    }

    // ================= RESPONSE MAPPER =================

    private TransactionResponse mapToResponse(
            BankTransaction transaction) {

        return new TransactionResponse(
                transaction.getId(),
                transaction.getReferenceNumber(),
                transaction.getAccount().getAccountNumber(),
                transaction.getTransactionType(),
                transaction.getAmount(),
                transaction.getBalanceAfter(),
                transaction.getStatus(),
                transaction.getDescription(),
                transaction.getCreatedAt()
        );
    }
}
