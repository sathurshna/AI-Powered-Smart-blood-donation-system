import { useState } from 'react';
import Login from './pages/Login';
import Register from './pages/Register';
import HospitalDashboard from './pages/HospitalDashboard';
import { getUser, clearToken } from './services/auth.service';
import { BloodDropIcon, SparklesIcon, DonorIcon } from './components/Icons';
import './App.css';

function App() {
  const [user, setUser] = useState(() => getUser());
  const [authView, setAuthView] = useState('login'); // 'login' | 'register'

  function handleLogout() {
    clearToken();
    setUser(null);
    setAuthView('login');
  }

  if (!user) {
    if (authView === 'register') {
      return (
        <Register
          onRegister={(newUser) => setUser(newUser)}
          onSwitchToLogin={() => setAuthView('login')}
        />
      );
    }
    return (
      <Login
        onLogin={(loggedInUser) => setUser(loggedInUser)}
        onSwitchToRegister={() => setAuthView('register')}
      />
    );
  }

  if (user.role === 'hospital') {
    return <HospitalDashboard user={user} onLogout={handleLogout} />;
  }

  // Fallback view for Donor & Admin
  return (
    <div style={{ minHeight: '100vh', background: 'radial-gradient(circle at top, #fef2f2 0%, #f8fafc 50%, #f1f5f9 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem' }}>
      <div style={{ maxWidth: '520px', width: '100%', background: '#ffffff', borderRadius: '16px', padding: '2.5rem', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.06), 0 0 0 1px #e2e8f0', textAlign: 'center' }}>
        <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#fee2e2', color: '#b91c1c', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem' }}>
          <BloodDropIcon size={26} color="#b91c1c" />
        </div>

        <h1 style={{ margin: '0 0 0.5rem 0', fontSize: '1.5rem', fontWeight: 800, color: '#0f172a' }}>
          Welcome, {user.email || 'Member'}
        </h1>
        <p style={{ margin: '0 0 1.5rem 0', color: '#64748b', fontSize: '0.9rem' }}>
          Authenticated Role: <strong style={{ color: '#b91c1c', textTransform: 'uppercase' }}>{user.role}</strong>
        </p>

        {user.role === 'donor' && (
          <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', padding: '1.25rem', borderRadius: '12px', textAlign: 'left', marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#166534', fontWeight: 700, fontSize: '0.95rem', marginBottom: '6px' }}>
              <DonorIcon size={18} color="#166534" />
              <span>Mobile Donor Companion</span>
            </div>
            <p style={{ margin: 0, fontSize: '0.85rem', color: '#374151', lineHeight: 1.5 }}>
              Donors receive direct emergency push notifications, track donations, and toggle instant availability through the React Native companion app.
            </p>
          </div>
        )}

        {user.role === 'admin' && (
          <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', padding: '1.25rem', borderRadius: '12px', textAlign: 'left', marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#1e40af', fontWeight: 700, fontSize: '0.95rem', marginBottom: '6px' }}>
              <SparklesIcon size={18} color="#1e40af" />
              <span>Platform Administration</span>
            </div>
            <p style={{ margin: 0, fontSize: '0.85rem', color: '#374151', lineHeight: 1.5 }}>
              Admin analytics & aggregated blood bank statistics console will mount here (Issue #39).
            </p>
          </div>
        )}

        <button
          onClick={handleLogout}
          style={{ width: '100%', height: '44px', background: '#0f172a', color: '#ffffff', border: 'none', borderRadius: '10px', fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer', transition: 'all 0.15s ease' }}
        >
          Sign Out of Account
        </button>
      </div>
    </div>
  );
}

export default App;
