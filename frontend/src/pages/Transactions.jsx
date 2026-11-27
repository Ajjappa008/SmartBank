
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowDownLeft,
  ArrowUpRight,
  Clock,
  RefreshCw,
  History,
} from "lucide-react";

import { accountAPI, transactionAPI } from "../services/api";

function Transactions() {
  const [accounts, setAccounts] = useState([]);
  const [accountId, setAccountId] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState("deposit");
  const [history, setHistory] = useState([]);

  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const getAccountId = (account) =>
    account.accountId ?? account.id;

  const selectedAccount = accounts.find(
    (account) => String(getAccountId(account)) === String(accountId)
  );

  const formatCurrency = (value) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(Number(value || 0));

  const getHistoryArray = (data) => {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.content)) return data.content;
    if (Array.isArray(data?.transactions)) return data.transactions;
    if (Array.isArray(data?.data)) return data.data;
    return [];
  };

  const loadHistory = async (id) => {
    if (!id) {
      setHistory([]);
      return;
    }

    try {
      setHistoryLoading(true);

      const response = await transactionAPI.getHistory(id);
      const transactions = getHistoryArray(response.data);

      setHistory(transactions);
      setError("");
    } catch (err) {
      console.error("Transaction history error:", err);
      setHistory([]);
      setError(
        err.response?.data?.message ||
        "Unable to load transaction history."
      );
    } finally {
      setHistoryLoading(false);
    }
  };

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await accountAPI.getMyAccounts();
      const data = Array.isArray(response.data) ? response.data : [];

      setAccounts(data);

      if (data.length > 0) {
        const firstId = String(getAccountId(data[0]));

        const validAccount = data.find(
          (account) =>
            String(getAccountId(account)) === String(accountId)
        );

        const nextId = validAccount
          ? String(getAccountId(validAccount))
          : firstId;

        setAccountId(nextId);
        await loadHistory(nextId);
      } else {
        setAccountId("");
        setHistory([]);
      }
    } catch (err) {
      console.error("Account loading error:", err);
      setError("Unable to load your accounts.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAccountChange = async (e) => {
    const id = e.target.value;

    setAccountId(id);
    setMessage("");
    setError("");

    await loadHistory(id);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    if (!accountId || Number(amount) <= 0) {
      setError("Select an account and enter a valid amount.");
      return;
    }

    try {
      setSubmitting(true);

      const requestData = {
        accountId: Number(accountId),
        amount: Number(amount),
        description:
          description.trim() ||
          (type === "deposit" ? "Cash deposit" : "Cash withdrawal"),
      };

      if (type === "deposit") {
        await transactionAPI.deposit(requestData);
        setMessage("Deposit completed successfully!");
      } else {
        await transactionAPI.withdraw(requestData);
        setMessage("Withdrawal completed successfully!");
      }

      setAmount("");
      setDescription("");

      await loadData();
    } catch (err) {
      console.error("Transaction submission error:", err);

      setError(
        err.response?.data?.message ||
        "Transaction failed. Please check your details and balance."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const getTransactionType = (item) =>
    String(item.transactionType || item.type || "TRANSACTION").toUpperCase();

  const isCredit = (item) => {
    const transactionType = getTransactionType(item);

    return (
      transactionType === "DEPOSIT" ||
      transactionType === "CREDIT" ||
      transactionType === "TRANSFER_IN"
    );
  };

  const getTransactionLabel = (item) => {
    const transactionType = getTransactionType(item);

    if (transactionType === "TRANSFER_IN") return "TRANSFER RECEIVED";
    if (transactionType === "TRANSFER_OUT") return "TRANSFER SENT";

    return transactionType.replaceAll("_", " ");
  };

  return (
    <main className="transaction-page">
      <header className="transaction-header">
        <Link to="/dashboard" className="back-link">
          <ArrowLeft size={18} />
          Dashboard
        </Link>

        <h1>Transactions</h1>
        <p>Manage deposits, withdrawals and account activity.</p>
      </header>

      <div className="transaction-layout">
        <section className="transaction-form-card">
          <h2>Make a transaction</h2>

          <div className="transaction-tabs">
            <button
              type="button"
              className={type === "deposit" ? "active" : ""}
              onClick={() => setType("deposit")}
            >
              <ArrowDownLeft size={17} />
              Deposit
            </button>

            <button
              type="button"
              className={type === "withdraw" ? "active" : ""}
              onClick={() => setType("withdraw")}
            >
              <ArrowUpRight size={17} />
              Withdraw
            </button>
          </div>

          {error && <div className="error-message">{error}</div>}
          {message && <div className="success-message">{message}</div>}

          <form onSubmit={handleSubmit}>
            <label>Select account</label>

            <select
              value={accountId}
              onChange={handleAccountChange}
              required
              disabled={loading || accounts.length === 0}
            >
              {accounts.length === 0 && (
                <option value="">No accounts available</option>
              )}

              {accounts.map((account) => {
                const id = getAccountId(account);

                return (
                  <option key={id} value={id}>
                    {account.accountType} - {account.accountNumber}
                  </option>
                );
              })}
            </select>

            {selectedAccount && (
              <p className="available-balance">
                Available balance: {formatCurrency(selectedAccount.balance)}
              </p>
            )}

            <label>Amount (INR)</label>

            <input
              type="number"
              min="0.01"
              step="0.01"
              placeholder="Enter amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />

            <label>Description</label>

            <input
              type="text"
              maxLength="255"
              placeholder="Enter transaction description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />

            <button
              type="submit"
              className="primary-button"
              disabled={submitting || loading || accounts.length === 0}
            >
              {submitting
                ? "Processing..."
                : type === "deposit"
                  ? "Confirm Deposit"
                  : "Confirm Withdrawal"}
            </button>
          </form>
        </section>

        <section className="history-card">
          <div className="history-heading">
            <div>
              <h2>Transaction History</h2>
              <p>
                {history.length} transaction
                {history.length !== 1 ? "s" : ""}
              </p>
            </div>

            <button
              type="button"
              className="history-refresh"
              onClick={() => loadHistory(accountId)}
              disabled={!accountId || historyLoading}
              title="Refresh history"
            >
              <RefreshCw
                size={19}
                className={historyLoading ? "spin" : ""}
              />
            </button>
          </div>

          {loading || historyLoading ? (
            <p className="empty-state">Loading transaction history...</p>
          ) : history.length === 0 ? (
            <div className="empty-state">
              <History size={35} />
              <h3>No transactions found</h3>
              <p>Your account transactions will appear here.</p>
            </div>
          ) : (
            <div className="history-list">
              {history.map((item, index) => {
                const credit = isCredit(item);

                return (
                  <div
                    className={`history-item ${
                      credit ? "credit-item" : "debit-item"
                    }`}
                    key={item.transactionId ?? item.id ?? index}
                  >
                    <div className="history-item-icon">
                      {credit ? (
                        <ArrowDownLeft size={19} />
                      ) : (
                        <ArrowUpRight size={19} />
                      )}
                    </div>

                    <div className="history-item-details">
                      <strong>{getTransactionLabel(item)}</strong>

                      <span>
                        {item.description || "Bank transaction"}
                      </span>

                      <small>
                        {item.createdAt || item.transactionDate
                          ? new Date(
                              item.createdAt || item.transactionDate
                            ).toLocaleString("en-IN")
                          : "Date unavailable"}
                      </small>

                      {item.status && (
                        <small className="transaction-status">
                          Status: {item.status}
                        </small>
                      )}
                    </div>

                    <strong className="history-amount">
                      {credit ? "+" : "-"}
                      {formatCurrency(item.amount)}
                    </strong>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

export default Transactions;
