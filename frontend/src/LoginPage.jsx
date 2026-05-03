import { useState } from 'react';

const API = 'http://localhost:3000';

function LoginPage({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch(`${API}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Login failed');
        setLoading(false);
        return;
      }

      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      onLogin(data.user, data.token);
    } catch (err) {
      setError('Network error. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: '#0f1117',
      backgroundImage:
        'radial-gradient(ellipse 80% 50% at 50% -20%, rgba(52, 211, 153, 0.12), transparent), radial-gradient(ellipse 60% 40% at 80% 60%, rgba(129, 140, 248, 0.08), transparent)',
      fontFamily: "'Outfit', system-ui, -apple-system, sans-serif",
    }}>
      <div style={{
        background: '#1e2230',
        borderRadius: '20px',
        padding: '48px 40px',
        boxShadow: '0 25px 60px rgba(0,0,0,0.5), 0 0 40px rgba(52, 211, 153, 0.05)',
        width: '100%',
        maxWidth: '420px',
        animation: 'fadeIn 0.6s ease-out',
        border: '1px solid #2a2f42',
        position: 'relative',
        overflow: 'hidden',
      }}>
        {/* Top accent bar */}
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '2px',
          background: 'linear-gradient(90deg, #34d399, #818cf8, #34d399)',
          backgroundSize: '200% 100%',
          animation: 'shimmer 4s linear infinite',
        }} />

        <h1 style={{
          textAlign: 'center',
          marginBottom: '6px',
          fontSize: '26px',
          fontWeight: '700',
          letterSpacing: '-0.03em',
          background: 'linear-gradient(135deg, #34d399 0%, #818cf8 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
        }}>
          🏫 Campus Booking
        </h1>
        <p style={{
          textAlign: 'center',
          color: '#5e6580',
          marginBottom: '32px',
          fontSize: '13px',
          letterSpacing: '0.5px',
        }}>
          Sign in to manage facility bookings
        </p>

        {error && (
          <div style={{
            background: 'rgba(248, 113, 113, 0.12)',
            border: '1px solid rgba(248, 113, 113, 0.2)',
            borderRadius: '10px',
            padding: '12px 16px',
            marginBottom: '20px',
            color: '#f87171',
            fontSize: '13px',
            fontWeight: '500',
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '20px' }}>
            <label style={{
              display: 'block',
              marginBottom: '6px',
              fontWeight: '600',
              color: '#5e6580',
              fontSize: '11px',
              textTransform: 'uppercase',
              letterSpacing: '1px',
            }}>
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@university.edu"
              required
              style={{
                width: '100%',
                padding: '12px 16px',
                borderRadius: '10px',
                border: '1px solid #2a2f42',
                fontSize: '14px',
                outline: 'none',
                transition: 'all 0.25s',
                boxSizing: 'border-box',
                background: '#262b3d',
                color: '#f0f2f8',
                fontFamily: "'Outfit', system-ui, sans-serif",
              }}
              onFocus={(e) => {
                e.target.style.borderColor = '#34d399';
                e.target.style.boxShadow = '0 0 0 3px rgba(52, 211, 153, 0.25)';
              }}
              onBlur={(e) => {
                e.target.style.borderColor = '#2a2f42';
                e.target.style.boxShadow = 'none';
              }}
            />
          </div>

          <div style={{ marginBottom: '28px' }}>
            <label style={{
              display: 'block',
              marginBottom: '6px',
              fontWeight: '600',
              color: '#5e6580',
              fontSize: '11px',
              textTransform: 'uppercase',
              letterSpacing: '1px',
            }}>
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
              style={{
                width: '100%',
                padding: '12px 16px',
                borderRadius: '10px',
                border: '1px solid #2a2f42',
                fontSize: '14px',
                outline: 'none',
                transition: 'all 0.25s',
                boxSizing: 'border-box',
                background: '#262b3d',
                color: '#f0f2f8',
                fontFamily: "'Outfit', system-ui, sans-serif",
              }}
              onFocus={(e) => {
                e.target.style.borderColor = '#34d399';
                e.target.style.boxShadow = '0 0 0 3px rgba(52, 211, 153, 0.25)';
              }}
              onBlur={(e) => {
                e.target.style.borderColor = '#2a2f42';
                e.target.style.boxShadow = 'none';
              }}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              padding: '14px',
              background: loading ? '#3a4060' : '#34d399',
              color: loading ? '#5e6580' : '#0f1117',
              border: 'none',
              borderRadius: '10px',
              fontSize: '14px',
              fontWeight: '700',
              cursor: loading ? 'wait' : 'pointer',
              transition: 'all 0.25s',
              boxShadow: loading ? 'none' : '0 4px 16px rgba(52, 211, 153, 0.3)',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              fontFamily: "'Outfit', system-ui, sans-serif",
            }}
            onMouseEnter={(e) => {
              if (!loading) {
                e.target.style.transform = 'translateY(-2px)';
                e.target.style.boxShadow = '0 8px 24px rgba(52, 211, 153, 0.35)';
              }
            }}
            onMouseLeave={(e) => {
              e.target.style.transform = 'translateY(0)';
              if (!loading) {
                e.target.style.boxShadow = '0 4px 16px rgba(52, 211, 153, 0.3)';
              }
            }}
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div style={{
          marginTop: '28px',
          padding: '16px',
          background: 'rgba(129, 140, 248, 0.06)',
          border: '1px solid rgba(129, 140, 248, 0.12)',
          borderRadius: '10px',
          fontSize: '12px',
          color: '#5e6580',
        }}>
          <p style={{ fontWeight: '600', marginBottom: '8px', color: '#818cf8', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Demo Credentials
          </p>
          <p style={{ marginBottom: '4px', color: '#9ca3b8' }}>
            <strong style={{ color: '#f0f2f8' }}>Admin:</strong> user1@thapar.edu / password
          </p>
          <p style={{ color: '#9ca3b8' }}>
            <strong style={{ color: '#f0f2f8' }}>Faculty:</strong> user2@thapar.edu / password
          </p>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
