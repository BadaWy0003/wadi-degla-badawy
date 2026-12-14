import { useState } from 'react';
import { useGlobalState } from '../GlobalStateContext';
import { Alert, Box, TextField, Button, Paper, Typography, Container, Link } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import apiClient from '../../util/client';

// Admin login (2026-12-14): email + password, then the second step: the 6-digit code from
// Google Authenticator (or a backup code). The first time, the admin scans a QR code to set up
// the app and gets 10 backup codes to keep (server: mfa.service.js).
export default function Login() {
  const { setGlobalState } = useGlobalState();
  const navigate = useNavigate();
  const [step, setStep] = useState('password'); // password | code | setup | backup
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [code, setCode] = useState('');
  const [ticket, setTicket] = useState('');
  const [setup, setSetup] = useState(null); // { qr, key }
  const [backupCodes, setBackupCodes] = useState([]);
  const [useBackup, setUseBackup] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loginData, setLoginData] = useState(null);

  const finish = async data => {
    localStorage.setItem('auth_token', data.token);
    // The login answer has no role; ask for the full profile (same call as on page load)
    // so role-based menus are right without a refresh.
    let profile = {};
    try {
      profile = (await apiClient.get(`/api/auth/admin/check-auth`, { quiet: true })).data;
    } catch {
      // fall back to the login answer
    }
    setGlobalState({ isLoggedIn: true, ...data, ...profile });
    navigate('/');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const run = async fn => {
    setError('');
    setBusy(true);
    try {
      await fn();
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please try again.');
      if (err.response?.status === 401 && /took too long|start again/i.test(err.response?.data?.message || '')) {
        setStep('password');
        setCode('');
      }
    } finally {
      setBusy(false);
    }
  };

  const submitPassword = e => {
    e.preventDefault();
    if (!formData.email || !formData.password) return setError('Please enter your email and password.');
    return run(async () => {
      const { data } = await apiClient.post(`/api/auth/admin/login`, formData, { quiet: true });
      setTicket(data.ticket);
      setCode('');
      if (data.mfa === 'setup') {
        setSetup({ qr: data.qr, key: data.key });
        setStep('setup');
      } else {
        setStep('code');
      }
    });
  };

  const submitCode = e => {
    e.preventDefault();
    return run(async () => {
      const { data } = await apiClient.post(`/api/auth/admin/login/code`, { ticket, code }, { quiet: true });
      if (data.backupLeft !== undefined) {
        setNotice(`You used a backup code. ${data.backupLeft} left.`);
        setLoginData(data);
        setStep('usedBackup');
        return;
      }
      await finish(data);
    });
  };

  const submitSetup = e => {
    e.preventDefault();
    return run(async () => {
      const { data } = await apiClient.post(`/api/auth/admin/login/setup`, { ticket, code }, { quiet: true });
      setBackupCodes(data.backupCodes || []);
      setLoginData(data);
      setStep('backup');
    });
  };

  const downloadCodes = () => {
    const text = `Wadi Degla admin panel – backup codes for ${formData.email}\nEach code works once, when you can't use the app.\n\n${backupCodes.join('\n')}\n`;
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'wadi-degla-admin-backup-codes.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const codeField = (
    <TextField
      margin="normal"
      required
      fullWidth
      autoFocus
      label={useBackup ? 'Backup code' : '6-digit code'}
      value={code}
      onChange={e => setCode(useBackup ? e.target.value : e.target.value.replace(/\D/g, '').slice(0, 6))}
      inputProps={useBackup ? { autoComplete: 'off' } : { inputMode: 'numeric', autoComplete: 'one-time-code', maxLength: 6 }}
    />
  );

  return (
    <Container component="main" maxWidth="xs">
      <Box sx={{ marginTop: 8, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <Paper elevation={3} sx={{ padding: 4, width: '100%' }}>
          <Typography component="h1" variant="h5" align="center" gutterBottom>
            Admin Login
          </Typography>

          {step === 'password' && (
            <Box component="form" onSubmit={submitPassword} sx={{ mt: 1 }}>
              <TextField
                margin="normal"
                required
                fullWidth
                id="email"
                label="Email Address"
                name="email"
                autoComplete="email"
                autoFocus
                value={formData.email}
                onChange={e => setFormData({ ...formData, email: e.target.value })}
              />
              <TextField
                margin="normal"
                required
                fullWidth
                name="password"
                label="Password"
                type="password"
                id="password"
                autoComplete="current-password"
                value={formData.password}
                onChange={e => setFormData({ ...formData, password: e.target.value })}
              />
              <Button type="submit" fullWidth variant="contained" sx={{ mt: 3, mb: 1 }} disabled={busy}>
                {busy ? 'Checking…' : 'Next'}
              </Button>
            </Box>
          )}

          {step === 'code' && (
            <Box component="form" onSubmit={submitCode} sx={{ mt: 1 }}>
              <Typography variant="body2" color="text.secondary">
                {useBackup
                  ? 'Type one of your backup codes (each works once).'
                  : 'Open Google Authenticator on your phone and type the 6-digit code for Wadi Degla Admin.'}
              </Typography>
              {codeField}
              <Button type="submit" fullWidth variant="contained" sx={{ mt: 2, mb: 1 }} disabled={busy || (!useBackup && code.length !== 6)}>
                {busy ? 'Checking…' : 'Sign in'}
              </Button>
              <Link
                component="button"
                type="button"
                variant="body2"
                onClick={() => {
                  setUseBackup(v => !v);
                  setCode('');
                }}
              >
                {useBackup ? 'Use the app code instead' : 'Lost your phone? Use a backup code'}
              </Link>
            </Box>
          )}

          {step === 'setup' && setup && (
            <Box component="form" onSubmit={submitSetup} sx={{ mt: 1 }}>
              <Alert severity="info" sx={{ mb: 2 }}>
                The admin panel now needs a second step at login, to keep it safe even if a password leaks. This setup is needed once.
              </Alert>
              <Typography variant="body2" sx={{ mb: 1 }}>
                1. Install <b>Google Authenticator</b> on your phone (free, App Store or Google Play).
              </Typography>
              <Typography variant="body2" sx={{ mb: 1 }}>
                2. In the app, tap <b>+</b> then <b>Scan a QR code</b>, and scan this:
              </Typography>
              <Box sx={{ textAlign: 'center', my: 1 }}>
                <Box component="img" src={setup.qr} alt="QR code for Google Authenticator" sx={{ width: 200, height: 200 }} />
              </Box>
              <Typography variant="caption" color="text.secondary" component="div" sx={{ mb: 1 }}>
                Can't scan? Choose "Enter a setup key" in the app and type: <b style={{ wordBreak: 'break-all' }}>{setup.key}</b>
              </Typography>
              <Typography variant="body2">3. Type the 6-digit code the app now shows:</Typography>
              {codeField}
              <Button type="submit" fullWidth variant="contained" sx={{ mt: 2, mb: 1 }} disabled={busy || code.length !== 6}>
                {busy ? 'Checking…' : 'Turn on and sign in'}
              </Button>
            </Box>
          )}

          {step === 'backup' && (
            <Box sx={{ mt: 1 }}>
              <Alert severity="success" sx={{ mb: 2 }}>
                The second step is on.
              </Alert>
              <Typography variant="body2" sx={{ mb: 1 }}>
                <b>Keep these 10 backup codes somewhere safe</b> (not on the same phone). If you lose your phone, each one lets you sign in once. They
                are shown only now.
              </Typography>
              <Box
                sx={{
                  fontFamily: 'monospace',
                  fontSize: 16,
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 0.5,
                  bgcolor: '#f6f3ee',
                  p: 1.5,
                  borderRadius: 1,
                  mb: 1.5,
                }}
              >
                {backupCodes.map(c => (
                  <span key={c}>{c}</span>
                ))}
              </Box>
              <Button fullWidth variant="outlined" sx={{ mb: 1 }} onClick={downloadCodes}>
                Download as a file
              </Button>
              <Button fullWidth variant="contained" onClick={() => finish(loginData)}>
                I saved them, continue
              </Button>
            </Box>
          )}

          {step === 'usedBackup' && (
            <Box sx={{ mt: 1 }}>
              <Alert severity="warning" sx={{ mb: 2 }}>
                {notice} If you lost your phone, ask the Owner to reset your second step (Settings → Users) and set it up again on your new phone.
              </Alert>
              <Button fullWidth variant="contained" onClick={() => finish(loginData)}>
                Continue
              </Button>
            </Box>
          )}

          {error && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {error}
            </Alert>
          )}
          {step !== 'password' && step !== 'backup' && step !== 'usedBackup' && (
            <Box sx={{ mt: 2, textAlign: 'center' }}>
              <Link
                component="button"
                type="button"
                variant="body2"
                onClick={() => {
                  setStep('password');
                  setCode('');
                  setError('');
                }}
              >
                Back
              </Link>
            </Box>
          )}
        </Paper>
      </Box>
    </Container>
  );
}
