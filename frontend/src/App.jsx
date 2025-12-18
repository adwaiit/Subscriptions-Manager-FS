import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import './App.css';

const API_URL = '/api';

function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [user, setUser] = useState(localStorage.getItem('user_name'));
  
  // If no token, show Auth Screen. If token, show Dashboard.
  if (!token) {
    return <AuthScreen onLogin={(t, n) => {
      localStorage.setItem('token', t);
      localStorage.setItem('user_name', n);
      setToken(t);
      setUser(n);
    }} />;
  }

  return <Dashboard token={token} user={user} onLogout={() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user_name');
    setToken(null);
    setUser(null);
  }} />;
}

// --- COMPONENT: AUTH SCREEN (Login/Register) ---
function AuthScreen({ onLogin }) {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const endpoint = isLogin ? '/auth/login' : '/auth/register';
    
    try {
      const res = await axios.post(`${API_URL}${endpoint}`, formData);
      if (isLogin) {
        onLogin(res.data.token, res.data.name);
      } else {
        alert("Registration successful! Please log in.");
        setIsLogin(true);
      }
    } catch (err) {
      setError(err.response?.data?.error || "An error occurred");
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1>{isLogin ? 'Welcome Back' : 'Create Account'}</h1>
        <p className="auth-subtitle">{isLogin ? 'Login to manage your subscriptions' : 'Start tracking your expenses today'}</p>
        
        {error && <div className="error-message">{error}</div>}

        <form onSubmit={handleSubmit} className="auth-form">
          {!isLogin && (
            <input 
              placeholder="Full Name" 
              value={formData.name}
              onChange={e => setFormData({...formData, name: e.target.value})}
              required
            />
          )}
          <input 
            type="email" 
            placeholder="Email Address" 
            value={formData.email}
            onChange={e => setFormData({...formData, email: e.target.value})}
            required
          />
          <input 
            type="password" 
            placeholder="Password" 
            value={formData.password}
            onChange={e => setFormData({...formData, password: e.target.value})}
            required
          />
          <button type="submit" className="btn-primary">
            {isLogin ? 'Log In' : 'Sign Up'}
          </button>
        </form>
        
        <p className="toggle-text">
          {isLogin ? "Don't have an account? " : "Already have an account? "}
          <span onClick={() => setIsLogin(!isLogin)}>
            {isLogin ? 'Sign Up' : 'Log In'}
          </span>
        </p>
      </div>
    </div>
  );
}

// --- COMPONENT: DASHBOARD (Main App) ---
function Dashboard({ token, user, onLogout }) {
  const [subscriptions, setSubscriptions] = useState([]);
  const [summary, setSummary] = useState({ monthlyTotal: 0, yearlyTotal: 0, categorySpend: [] });
  const [suggestions, setSuggestions] = useState([]);
  
  const [form, setForm] = useState({
    name: '', category: 'Software', cost: '', billing_cycle: 'monthly',
    start_date: '', next_payment_date: '', last_used_date: ''
  });

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

  // Add Token to every request
  const authAxios = axios.create({
    baseURL: API_URL,
    headers: { Authorization: `Bearer ${token}` }
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const subsRes = await authAxios.get(`/subscriptions`);
      const sumRes = await authAxios.get(`/dashboard/summary`);
      const aiRes = await authAxios.get(`/ai/suggestions`);
      
      setSubscriptions(subsRes.data);
      setSummary(sumRes.data);
      setSuggestions(aiRes.data);
    } catch (err) {
      if(err.response?.status === 401 || err.response?.status === 403) onLogout();
      console.error(err);
    }
  };

  const handleDelete = async (id) => {
    if(window.confirm("Are you sure you want to cancel this subscription?")) {
      try {
        await authAxios.delete(`/subscriptions/${id}`);
        fetchData();
      } catch (err) { alert(err.message); }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await authAxios.post(`/subscriptions`, form);
      fetchData();
      setForm({ name: '', category: 'Software', cost: '', billing_cycle: 'monthly', start_date: '', next_payment_date: '', last_used_date: '' });
      alert("Subscription added!");
    } catch (error) {
      alert("Failed to add: " + (error.response?.data?.error || error.message));
    }
  };

  return (
    <div className="app-container">
      <header className="top-nav">
        <h1>AI Subscription Manager</h1>
        <div className="user-section">
          <span>Hello, {user}</span>
          <button onClick={onLogout} className="btn-logout">Logout</button>
        </div>
      </header>

      <main className="main-content">
        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-label">Monthly Spend</span>
            <div className="stat-value">₹{summary.monthlyTotal}</div>
          </div>
          <div className="stat-card">
            <span className="stat-label">Yearly Forecast</span>
            <div className="stat-value">₹{summary.yearlyTotal}</div>
          </div>
          <div className="stat-card ai-card">
            <div className="ai-header">
              <span className="ai-icon">✨</span>
              <h3>AI Insights</h3>
            </div>
            <div className="ai-content">
              {suggestions.length === 0 ? <p className="suggestion-item">No optimizations needed.</p> : (
                <ul className="suggestion-list">
                  {suggestions.map((s, i) => <li key={i} className={`suggestion-item`}>{s.message}</li>)}
                </ul>
              )}
            </div>
          </div>
        </div>

        <div className="content-split">
          <div className="left-column">
             <div className="card chart-card">
              <h3>Spend by Category</h3>
              <div style={{ width: '100%', height: 300 }}>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={summary.categorySpend} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={5}>
                      {summary.categorySpend.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => `₹${value}`} />
                    <Legend verticalAlign="bottom" height={36}/>
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card">
              <h3>Active Subscriptions</h3>
              <div className="table-wrapper">
                <table className="sub-table">
                  <thead>
                    <tr><th>Name</th><th>Category</th><th>Cost</th><th>Cycle</th><th>Next Payment</th><th>Actions</th></tr>
                  </thead>
                  <tbody>
                    {subscriptions.map(sub => (
                      <tr key={sub.id}>
                        <td className="fw-bold">{sub.name}</td>
                        <td><span className={`badge ${sub.category.toLowerCase()}`}>{sub.category}</span></td>
                        <td>₹{sub.cost}</td>
                        <td>{sub.billing_cycle}</td>
                        <td>{new Date(sub.next_payment_date).toLocaleDateString()}</td>
                        <td>
                          <button onClick={() => handleDelete(sub.id)} className="btn-icon">
                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="right-column">
            <div className="card form-card">
              <h3>Add New Subscription</h3>
              <form onSubmit={handleSubmit} className="modern-form">
                <div className="form-group"><label>Service Name</label><input placeholder="e.g. Netflix" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required /></div>
                <div className="form-row">
                  <div className="form-group"><label>Category</label><select value={form.category} onChange={e => setForm({...form, category: e.target.value})}><option>Entertainment</option><option>Software</option><option>Infrastructure</option><option>Utilities</option></select></div>
                  <div className="form-group"><label>Cost (₹)</label><input type="number" placeholder="0.00" value={form.cost} onChange={e => setForm({...form, cost: e.target.value})} required /></div>
                </div>
                <div className="form-row">
                  <div className="form-group"><label>Billing Cycle</label><select value={form.billing_cycle} onChange={e => setForm({...form, billing_cycle: e.target.value})}><option value="monthly">Monthly</option><option value="yearly">Yearly</option></select></div>
                  <div className="form-group"><label>Next Payment</label><input type="date" value={form.next_payment_date} onChange={e => setForm({...form, next_payment_date: e.target.value})} required /></div>
                </div>
                <div className="form-row">
                   <div className="form-group"><label>Start Date</label><input type="date" value={form.start_date} onChange={e => setForm({...form, start_date: e.target.value})} required /></div>
                  <div className="form-group"><label>Last Used</label><input type="date" value={form.last_used_date} onChange={e => setForm({...form, last_used_date: e.target.value})} /></div>
                </div>
                <button type="submit" className="btn-primary">Add Subscription</button>
              </form>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;