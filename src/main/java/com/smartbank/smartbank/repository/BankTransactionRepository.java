
package com.smartbank.smartbank.repository;

import com.smartbank.smartbank.entity.Account;
import com.smartbank.smartbank.entity.BankTransaction;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface BankTransactionRepository
        extends JpaRepository<BankTransaction, Long> {

    Optional<BankTransaction> findByReferenceNumber(
            String referenceNumber);

    List<BankTransaction> findByAccountOrderByCreatedAtDesc(
            Account account);
}
