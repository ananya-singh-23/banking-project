import { useEffect, useState } from 'react'
import { ArrowRight, Landmark, LogOut, Mail, Plus, ReceiptText, RefreshCw, ScrollText, Send, Shield, Trash2, UserRound, WalletCards } from 'lucide-react'
import './App.css'

const TOKEN_KEY = 'banking_token'
const USER_KEY = 'banking_user'
const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

async function api(path, options = {}) {
  const token = localStorage.getItem(TOKEN_KEY)
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.message || 'Request failed')
  return data
}

function AuthScreen({ onAuthenticated }) {
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({ Name:'', email:'', password:'' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const payload = mode === 'register'
        ? { Name: form.Name, email: form.email, password: form.password }
        : { email: form.email, password: form.password }
      const data = await api(`/api/auth/${mode}`, { method:'POST', body:JSON.stringify(payload) })
      localStorage.setItem(TOKEN_KEY, data.token)
      localStorage.setItem(USER_KEY, JSON.stringify(data.user))
      onAuthenticated(data.user)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-layout">
      <section className="auth-brand">
        <div className="brand-lockup"><span className="brand-icon"><Landmark size={22}/></span><strong>Northstar</strong></div>
        <div>
          <p className="eyebrow">Private banking</p>
          <h1>Move money with clarity.</h1>
          <p>A focused view of your accounts and transfers, without the noise.</p>
        </div>
      </section>
      <section className="auth-panel">
        <form className="auth-form" onSubmit={submit}>
          <p className="eyebrow">{mode === 'login' ? 'Welcome back' : 'Create account'}</p>
          <h2>{mode === 'login' ? 'Sign in' : 'Register'}</h2>
          {mode === 'register' && <label>Full name<input value={form.Name} onChange={e => setForm({...form,Name:e.target.value})} required /></label>}
          <label>Email address<input type="email" value={form.email} onChange={e => setForm({...form,email:e.target.value})} required /></label>
          <label>Password<input type="password" minLength={6} value={form.password} onChange={e => setForm({...form,password:e.target.value})} required /></label>
          {error && <div className="form-error">{error}</div>}
          <button className="primary-button" disabled={loading}>{loading ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create account'} <ArrowRight size={16}/></button>
          <button className="text-button" type="button" onClick={() => {setMode(mode === 'login' ? 'register' : 'login'); setError('')}}>
            {mode === 'login' ? 'New to Northstar? Create an account' : 'Already have an account? Sign in'}
          </button>
        </form>
      </section>
    </main>
  )
}

function Dashboard({ user, onLogout }) {
  const [accounts, setAccounts] = useState([])
  const [allAccounts, setAllAccounts] = useState([])
  const [balances, setBalances] = useState({})
  const [notice, setNotice] = useState('')
  const [transferOpen, setTransferOpen] = useState(false)
  const [transfer, setTransfer] = useState({ fromAccount:'', toAccount:'', amount:'' })
  const [transferLoading,setTransferLoading] = useState(false)
  const [activeTab, setActiveTab] = useState('overview')
  const [transactions, setTransactions] = useState([])
  const [ledgerEntries, setLedgerEntries] = useState([])
  const [emailLoading, setEmailLoading] = useState(false)

  async function loadAccounts() {
    const data = await api('/api/accounts')
    setAccounts(data.accounts || [])
  }

  async function loadActivity() {
    const [transactionData, ledgerData] = await Promise.all([
      api('/api/transactions'),
      api('/api/transactions/ledger'),
    ])
    setTransactions(transactionData.transactions || [])
    setLedgerEntries(ledgerData.entries || [])
  }

  useEffect(() => {
    loadAccounts().catch(err => setNotice(err.message))
    loadActivity().catch(err => setNotice(err.message))
    if (user.systemuser) {
      api('/api/accounts/system/all')
        .then(data => setAllAccounts(data.accounts || []))
        .catch(err => setNotice(err.message))
    }
  }, [user.systemuser])

  useEffect(() => {
    accounts.forEach(async account => {
      try {
        const data = await api(`/api/accounts/balance/${account._id}`)
        setBalances(current => ({...current,[account._id]:data.balance}))
      } catch {}
    })
  }, [accounts])

  async function createAccount() {
    try {
      await api('/api/accounts', { method:'POST', body:'{}' })
      setNotice('Account created')
      loadAccounts()
    } catch (err) { setNotice(err.message) }
  }

  async function deleteAccount(accountId) {
    if (!window.confirm('Permanently delete this account from the database? It must have a zero balance and no financial history.')) return
    try {
      await api(user.systemuser ? `/api/accounts/system/${accountId}` : `/api/accounts/${accountId}`, { method:'DELETE' })
      setNotice('Account deleted permanently from the database')
      setBalances(current => {
        const next = {...current}
        delete next[accountId]
        return next
      })
      loadAccounts()
      if (user.systemuser) api('/api/accounts/system/all').then(data => setAllAccounts(data.accounts || [])).catch(() => {})
    } catch (err) { setNotice(err.message) }
  }

  async function sendTransfer(event) {
    event.preventDefault()
    setTransferLoading(true)
    setTransferOpen(false)
    setTransfer({fromAccount:'',toAccount:'',amount:''})
    try {
      const data = await api(user.systemuser ? '/api/transactions/system/initial_funds' : '/api/transactions', {
        method:'POST',
        body:JSON.stringify(user.systemuser
          ? { toAccount: transfer.toAccount, amount:Number(transfer.amount), idempotencyKey:crypto.randomUUID() }
          : {...transfer, amount:Number(transfer.amount), idempotencyKey:crypto.randomUUID()})
      })
      setNotice(data.message)
      loadAccounts()
      await loadActivity()
      if (user.systemuser) api('/api/accounts/system/all').then(data => setAllAccounts(data.accounts || [])).catch(() => {})
    } catch (err) { setNotice(err.message) }
    finally { setTransferLoading(false) }
  }

  async function logout() {
    await api('/api/auth/logout', { method:'POST', body:'{}' }).catch(() => {})
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    onLogout()
  }

  async function sendTestEmail() {
    setEmailLoading(true)
    try {
      const data = await api('/api/transactions/email/test', { method:'POST', body:'{}' })
      setNotice(data.message)
    } catch (err) { setNotice(err.message) }
    finally { setEmailLoading(false) }
  }

  const total = Object.values(balances).reduce((sum,value) => sum + Number(value || 0), 0)

  return (
    <div className="dashboard">
      <aside className="sidebar">
        <div className="brand-lockup"><span className="brand-icon"><Landmark size={20}/></span><strong>Northstar</strong></div>
        <nav>
          <button className={activeTab === 'overview' ? 'active' : ''} onClick={() => setActiveTab('overview')}><WalletCards size={18}/> Overview</button>
          <button className={activeTab === 'profile' ? 'active' : ''} onClick={() => setActiveTab('profile')}><UserRound size={18}/> Profile</button>
          <button className={activeTab === 'transactions' ? 'active' : ''} onClick={() => setActiveTab('transactions')}><ReceiptText size={18}/> Transactions</button>
          <button className={activeTab === 'ledger' ? 'active' : ''} onClick={() => setActiveTab('ledger')}><ScrollText size={18}/> Ledger</button>
          <button className={activeTab === 'gmail' ? 'active' : ''} onClick={() => setActiveTab('gmail')}><Mail size={18}/> Gmail</button>
          {user.systemuser && <button className={activeTab === 'system' ? 'active' : ''} onClick={() => setActiveTab('system')}><Shield size={18}/> System admin</button>}
        </nav>
        <button className="logout" onClick={logout}><LogOut size={17}/> Sign out</button>
      </aside>
      <main className="main-content">
        <header className="topbar"><div><p>{activeTab === 'profile' ? 'Customer profile' : activeTab === 'system' ? 'System administration' : activeTab === 'transactions' ? 'Money movement' : activeTab === 'ledger' ? 'Account entries' : activeTab === 'gmail' ? 'Email notifications' : 'Overview'}</p><h1>{activeTab === 'profile' ? 'Your information' : activeTab === 'system' ? 'All bank accounts' : activeTab === 'transactions' ? 'Transactions' : activeTab === 'ledger' ? 'Ledger' : activeTab === 'gmail' ? 'Gmail notifications' : `Good morning, ${user?.Name || 'Customer'}`}</h1></div><div className="user-avatar">{(user?.Name || 'C').charAt(0)}</div></header>
        {notice && <div className="notice">{notice}<button onClick={() => setNotice('')}>×</button></div>}
        {activeTab === 'transactions' && (
          <section className="activity-section">
            <div className="activity-toolbar"><button onClick={() => loadActivity().catch(err => setNotice(err.message))}><RefreshCw size={15}/> Refresh</button></div>
            {transactions.length === 0 ? <div className="empty-state"><ReceiptText size={28}/><h3>No transactions yet</h3><p>Your account activity will appear here.</p></div> :
              <div className="accounts-list">{transactions.map(item => (
                <article className="account-row activity-row" key={item._id}>
                  <div className="account-icon"><Send size={18}/></div>
                  <div className="account-name"><strong>{item.status}</strong><span>{item.fromAccount?.user?.Name || 'Source account'} ({String(item.fromAccount?._id || item.fromAccount).slice(-8)}) → {item.toAccount?.user?.Name || 'Destination account'} ({String(item.toAccount?._id || item.toAccount).slice(-8)})</span></div>
                  <div className={`status ${item.status}`}>{item.status}</div>
                  <strong className="account-balance">{accounts.some(account => String(account._id) === String(item.fromAccount?._id || item.fromAccount)) ? '−' : '+'} ₹ {Number(item.amount).toLocaleString('en-IN')}</strong>
                </article>
              ))}</div>}
          </section>
        )}
        {activeTab === 'ledger' && (
          <section className="activity-section">
            <div className="activity-toolbar"><button onClick={() => loadActivity().catch(err => setNotice(err.message))}><RefreshCw size={15}/> Refresh</button></div>
            {ledgerEntries.length === 0 ? <div className="empty-state"><ScrollText size={28}/><h3>No ledger entries</h3><p>Credits and debits will appear here.</p></div> :
              <div className="accounts-list">{ledgerEntries.map(entry => (
                <article className="account-row activity-row" key={entry._id}>
                  <div className="account-icon"><ScrollText size={18}/></div>
                  <div className="account-name"><strong>{entry.type}</strong><span>{entry.account?.user?.Name || 'Account'} ({String(entry.account?._id || entry.account).slice(-8)}){entry.transaction?.fromAccount && entry.transaction?.toAccount ? ` · ${entry.type === 'debit' ? 'to' : 'from'} ${entry.type === 'debit' ? (entry.transaction.toAccount?.user?.Name || 'destination') : (entry.transaction.fromAccount?.user?.Name || 'source')}` : ''}</span></div>
                  <div className={`status ${entry.type}`}>{entry.type}</div>
                  <strong className="account-balance">{entry.type === 'debit' ? '−' : '+'} ₹ {Number(entry.amount).toLocaleString('en-IN')}</strong>
                </article>
              ))}</div>}
          </section>
        )}
        {activeTab === 'gmail' && (
          <section className="gmail-card">
            <div className="gmail-icon"><Mail size={24}/></div>
            <div><p className="eyebrow">Connected notification address</p><h2>{user?.email}</h2><p>Northstar sends transaction and account notifications to this Gmail address.</p></div>
            <button className="primary-button" onClick={sendTestEmail} disabled={emailLoading}>{emailLoading ? 'Sending...' : 'Send test notification'} <Send size={16}/></button>
          </section>
        )}
        {activeTab === 'profile' && (
          <section className="profile-card">
            <div className="profile-avatar">{(user?.Name || 'C').charAt(0)}</div>
            <div><p className="eyebrow">Personal details</p><h2>{user?.Name}</h2></div>
            <dl><div><dt>Email address</dt><dd>{user?.email}</dd></div><div><dt>Customer ID</dt><dd>{user?.id}</dd></div><div><dt>Account type</dt><dd>{user?.systemuser ? 'System administrator' : 'Customer'}</dd></div></dl>
          </section>
        )}
        {activeTab === 'system' && user.systemuser && (
          <section className="accounts-section">
            <div className="section-title"><h2>Every account</h2><button onClick={() => setTransferOpen(true)}><Send size={15}/> Fund account</button></div>
            <div className="accounts-list">{allAccounts.map(account => (
              <article className="account-row" key={account._id}>
                <div className="account-icon"><Landmark size={19}/></div>
                <div className="account-name"><strong>{account.user?.Name || 'Customer'}</strong><span>{account.user?.email || 'No email'} · {account._id}</span></div>
                <div className={`status ${account.status}`}>{account.status}</div>
                <strong className="account-balance">₹ {Number(account.balance || 0).toLocaleString('en-IN',{maximumFractionDigits:2})}</strong>
                <button className="delete-account" onClick={() => deleteAccount(account._id)} title="Delete account"><Trash2 size={16}/></button>
              </article>
            ))}</div>
          </section>
        )}
        {activeTab === 'overview' && <>
        <section className="summary-grid">
          <div className="balance-card"><p>Total balance</p><h2>₹ {total.toLocaleString('en-IN',{maximumFractionDigits:2})}</h2><span>Across {accounts.length} account{accounts.length === 1 ? '' : 's'}</span></div>
          <button className="action-card" onClick={() => setTransferOpen(true)}><Send size={20}/><span><strong>Transfer money</strong><small>Send to an account</small></span><ArrowRight size={18}/></button>
          <button className="action-card" onClick={createAccount}><Plus size={20}/><span><strong>New account</strong><small>Add a bank account</small></span><ArrowRight size={18}/></button>
        </section>
        <section className="accounts-section">
          <div className="section-title"><h2>Your accounts</h2><button onClick={createAccount}><Plus size={15}/> New account</button></div>
          {accounts.length === 0 ? <div className="empty-state"><WalletCards size={28}/><h3>No accounts yet</h3><p>Create an account to start banking.</p><button className="primary-button" onClick={createAccount}>Create account</button></div> :
            <div className="accounts-list">{accounts.map(account => (
              <article className="account-row" key={account._id}>
                <div className="account-icon"><Landmark size={19}/></div>
                <div className="account-name"><strong>Primary account</strong><span>{account.currency} · **** {String(account._id).slice(-4)}</span></div>
                <div className={`status ${account.status}`}>{account.status}</div>
                <strong className="account-balance">₹ {Number(balances[account._id] || 0).toLocaleString('en-IN',{maximumFractionDigits:2})}</strong>
                <button className="delete-account" onClick={() => deleteAccount(account._id)} title="Delete account"><Trash2 size={16}/></button>
              </article>
            ))}</div>}
        </section>
        </>}
      </main>
      {transferOpen && (
        <div className="modal">
          <button className="modal-bg" onClick={() => setTransferOpen(false)} aria-label="Close"/>
          <form className="transfer-form" onSubmit={sendTransfer}>
            <div className="modal-title"><div><p className="eyebrow">New transfer</p><h2>Send money</h2></div><button type="button" onClick={() => setTransferOpen(false)}>×</button></div>
            {!user.systemuser && <label>From account<select value={transfer.fromAccount} onChange={e => setTransfer({...transfer,fromAccount:e.target.value})} required><option value="">Select account</option>{accounts.map(a => <option key={a._id} value={a._id}>{String(a._id).slice(-8)}</option>)}</select></label>}
            <label>{user.systemuser ? 'Destination account' : 'Destination account'}{user.systemuser
              ? <select value={transfer.toAccount} onChange={e => setTransfer({...transfer,toAccount:e.target.value})} required><option value="">Select any account</option>{allAccounts.map(a => <option key={a._id} value={a._id}>{a.user?.Name || 'Customer'} · {String(a._id).slice(-8)}</option>)}</select>
              : <input value={transfer.toAccount} onChange={e => setTransfer({...transfer,toAccount:e.target.value})} required />}
            </label>
            <label>Amount (₹)<input type="number" min="0.01" step="0.01" value={transfer.amount} onChange={e => setTransfer({...transfer,amount:e.target.value})} required /></label>
            <button className="primary-button" disabled={transferLoading}>{transferLoading ? 'Processing...' : user.systemuser ? 'Fund account' : 'Complete transfer'} <Send size={16}/></button>
          </form>
        </div>
      )}
    </div>
  )
}

export default function App() {
  const [user,setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem(USER_KEY)) } catch { return null }
  })
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) setUser(null)
  }, [])
  return user ? <Dashboard user={user} onLogout={() => setUser(null)} /> : <AuthScreen onAuthenticated={setUser}/>
}
