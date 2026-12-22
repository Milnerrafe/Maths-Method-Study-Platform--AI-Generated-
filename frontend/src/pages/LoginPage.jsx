import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, InlineNotification, PasswordInput, TextInput, Tile } from '@carbon/react';
import { ArrowRight, User } from '@carbon/icons-react';
import { useAuth } from '../AuthContext';

export default function LoginPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'register') await register(email, password);
      else await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const changeMode = (nextMode) => {
    setMode(nextMode);
    setError('');
  };

  return (
    <div className="page auth-page">
      <Tile className="auth-card">
        <div className="auth-intro"><User size={28} /><p className="eyebrow">Your learning, saved</p><h1>{mode === 'login' ? 'Welcome back.' : 'Start your study path.'}</h1><p>{mode === 'login' ? 'Log in to continue where you left off.' : 'Create an account with just an email and password.'}</p></div>
        <div className="auth-tabs" role="tablist" aria-label="Account action">
          <button role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'active' : ''} onClick={() => changeMode('login')}>Log in</button>
          <button role="tab" aria-selected={mode === 'register'} className={mode === 'register' ? 'active' : ''} onClick={() => changeMode('register')}>Create account</button>
        </div>
        {error && <InlineNotification kind="error" title="Unable to continue" subtitle={error} lowContrast />}
        <form onSubmit={submit} className="auth-form">
          <TextInput id="email" type="email" labelText="Email" placeholder="you@example.com" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
          <PasswordInput id="password" labelText="Password" placeholder={mode === 'register' ? 'At least 8 characters' : 'Your password'} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} />
          <Button type="submit" disabled={busy} renderIcon={ArrowRight}>{busy ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account'}</Button>
        </form>
        <p className="auth-switch">{mode === 'login' ? 'New to Study Maths?' : 'Already have an account?'} <button onClick={() => changeMode(mode === 'login' ? 'register' : 'login')}>{mode === 'login' ? 'Create an account' : 'Log in'}</button></p>
        <Link className="text-link" to="/curriculum">Browse lessons without an account</Link>
      </Tile>
    </div>
  );
}
