
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRightLeft, Send, Wallet } from "lucide-react";
import { accountAPI, transactionAPI } from "../services/api";

function Transfer() {
  const navigate = useNavigate();

  const [accounts, setAccounts] = useState([]);
  const [fromAccountId, setFromAccountId] = useState("");
  const [toAccountNumber, setToAccountNumber] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadAccounts = async () => {
    try {
      const response = await accountAPI.getMyAccounts();
      const data = Array.isArray(response.data) ? response.data : [];

      setAccounts(data);

      if (data.length > 0) {
        const firstAccount = data[0];
        setFromAccountId(
          String(firstAccount.accountId ?? firstAccount.id)
        );
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load your accounts. Please try again."
      );
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => {
    loadAccounts();
  }, []);

  const selectedAccount = accounts.find(
    (account) =>
      String(account.accountId ?? account.id) === String(fromAccountId)
  );

  const formatCurrency = (value) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(Number(value || 0));

  const handleTransfer = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!fromAccountId) {
      setError("Please select your source account.");
      return;
    }

    if (!toAccountNumber.trim()) {
      setError("Please enter the beneficiary account number.");
      return;
    }

    if (
      selectedAccount?.accountNumber &&
      selectedAccount.accountNumber === toAccountNumber.trim()
    ) {
      setError("You cannot transfer money to the same account.");
      return;
    }

    if (!amount || Number(amount) <= 0) {
      setError("Enter a valid transfer amount.");
      return;
    }

    if (
      selectedAccount &&
      Number(amount) > Number(selectedAccount.balance)
    ) {
      setError("Insufficient account balance.");
      return;
    }

    try {
      setLoading(true);

      await transactionAPI.transfer({
        fromAccountId: Number(fromAccountId),
        toAccountNumber: toAccountNumber.trim(),
        amount: Number(amount),
        description: description.trim() || "Fund transfer",
      });

      setSuccess("Your fund transfer was completed successfully.");
      setToAccountNumber("");
      setAmount("");
      setDescription("");

      await loadAccounts();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.response?.data ||
        "Transfer failed. Please check the details and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return <div className="transfer-page">Loading your accounts...</div>;
  }

  return (
    <div className="transfer-page">
      <header className="transfer-header">
        <button
          className="back-link"
          onClick={() => navigate("/dashboard")}
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </button>

        <h1>Fund Transfer</h1>
        <p>Transfer money securely to another SmartBank account.</p>
      </header>

      <main className="transfer-container">
        <section className="transfer-form-card">
          <div className="transfer-card-heading">
            <div className="transfer-icon">
              <ArrowRightLeft size={22} />
            </div>
            <div>
              <h2>Send Money</h2>
              <p>Enter the recipient and transfer details.</p>
            </div>
          </div>

          {error && <div className="message error-message">{String(error)}</div>}
          {success && (
            <div className="message success-message">{success}</div>
          )}

          {accounts.length === 0 ? (
            <div className="no-accounts">
              <Wallet size={30} />
              <h3>No bank account found</h3>
              <p>Create an account before making a transfer.</p>
              <button
                className="primary-button"
                onClick={() => navigate("/dashboard")}
              >
                Go to Dashboard
              </button>
            </div>
          ) : (
            <form onSubmit={handleTransfer}>
              <div className="form-group">
                <label htmlFor="fromAccount">Transfer From</label>
                <select
                  id="fromAccount"
                  value={fromAccountId}
                  onChange={(e) => setFromAccountId(e.target.value)}
                  required
                >
                  {accounts.map((account) => {
                    const id = account.accountId ?? account.id;

                    return (
                      <option key={id} value={id}>
                        {account.accountType || "Account"} -{" "}
                        {account.accountNumber || `ID ${id}`}
                      </option>
                    );
                  })}
                </select>
              </div>

              {selectedAccount && (
                <div className="transfer-balance">
                  <span>Available Balance</span>
                  <strong>{formatCurrency(selectedAccount.balance)}</strong>
                </div>
              )}

              <div className="form-group">
                <label htmlFor="toAccountNumber">
                  Beneficiary Account Number
                </label>
                <input
                  id="toAccountNumber"
                  type="text"
                  value={toAccountNumber}
                  onChange={(e) => setToAccountNumber(e.target.value)}
                  placeholder="Enter recipient's account number"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="amount">Transfer Amount (₹)</label>
                <input
                  id="amount"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="Enter amount"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="description">Description</label>
                <input
                  id="description"
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. Rent payment"
                />
              </div>

              <button
                type="submit"
                className="primary-button transfer-submit"
                disabled={loading}
              >
                <Send size={17} />
                {loading ? "Processing..." : "Transfer Money"}
              </button>
            </form>
          )}
        </section>

        <aside className="transfer-info-card">
          <Wallet size={25} />
          <h3>Secure Transfers</h3>
          <p>
            Transfers are processed through your SmartBank account.
            Make sure the beneficiary account number is correct before
            submitting.
          </p>
          <div className="transfer-info-note">
            Always verify the recipient details before confirming a transfer.
          </div>
        </aside>
      </main>
    </div>
  );
}

export default Transfer;
