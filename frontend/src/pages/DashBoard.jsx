
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  Send,
  CreditCard,
  Clock,
  RefreshCw,
  LogOut,
  TrendingUp,
} from "lucide-react";

import { accountAPI } from "../services/api";
import { useAuth } from "../context/AuthContext";

function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAccounts = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await accountAPI.getMyAccounts();
      setAccounts(response.data);
    } catch (err) {
      setError("Unable to load your accounts. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAccounts();
  }, []);

  const totalBalance = accounts.reduce(
    (total, account) => total + Number(account.balance || 0),
    0
  );

  const formatCurrency = (amount) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(amount);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="dashboard-page">
      <header className="dashboard-header">
        <div className="brand">
          <div className="brand-icon">S</div>
          <span>SmartBank</span>
        </div>

        <div className="header-right">
          <span>{user?.email}</span>
          <button className="logout-button" onClick={handleLogout}>
            <LogOut size={17} />
            Logout
          </button>
        </div>
      </header>

      <main className="dashboard-main">
        <div className="welcome-section">
          <div>
            <p className="eyebrow">CUSTOMER DASHBOARD</p>
            <h1>Welcome back!</h1>
            <p>Here's an overview of your banking activity.</p>
          </div>

          <button className="refresh-button" onClick={loadAccounts}>
            <RefreshCw size={16} /> Refresh
          </button>
        </div>

        {error && <div className="error-message">{error}</div>}

        <section className="balance-card">
          <div className="balance-card-top">
            <div>
              <p>Total available balance</p>
              <h2>
                {loading ? "Loading..." : formatCurrency(totalBalance)}
              </h2>
            </div>
            <div className="balance-icon">
              <Wallet size={27} />
            </div>
          </div>

          <div className="balance-card-bottom">
            <span>
              <CreditCard size={16} /> {accounts.length} bank account(s)
            </span>
            <span>
              <TrendingUp size={16} /> SmartBank
            </span>
          </div>
        </section>

        <section className="quick-actions">
          <h2>Quick actions</h2>

          <div className="action-grid">
            <button
              className="action-card"
              onClick={() => navigate("/transactions")}
            >
              <div className="action-icon deposit-icon">
                <ArrowDownLeft />
              </div>
              <span>Deposit / Withdraw</span>
            </button>

            <button
              className="action-card"
              onClick={() => navigate("/transfer")}
            >
              <div className="action-icon transfer-icon">
                <Send />
              </div>
              <span>Transfer money</span>
            </button>

            <button
              className="action-card"
              onClick={() => navigate("/transactions")}
            >
              <div className="action-icon history-icon">
                <Clock />
              </div>
              <span>Transaction history</span>
            </button>
          </div>
        </section>

        <section className="accounts-section">
          <div className="section-heading">
            <h2>My accounts</h2>
            <span>{accounts.length} account(s)</span>
          </div>

          {loading ? (
            <p className="empty-state">Loading your accounts...</p>
          ) : accounts.length === 0 ? (
            <p className="empty-state">No bank accounts found.</p>
          ) : (
            <div className="account-grid">
              {accounts.map((account) => (
                <div className="account-card" key={account.id}>
                  <div className="account-card-top">
                    <div className="account-small-icon">
                      <CreditCard size={21} />
                    </div>
                    <span className="status-active">
                      {account.status}
                    </span>
                  </div>

                  <p className="account-type">{account.accountType} ACCOUNT</p>

                  <h3>{formatCurrency(Number(account.balance || 0))}</h3>

                  <p className="account-number">
                    A/C: {account.accountNumber}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default Dashboard;
