import React, { useState } from 'react';
import { TextField, Button, Typography, Paper, Grid } from '@mui/material';
import axios from 'axios';

function LoginRegister({ onLoginSuccess, onRegisterSuccess }) {
  const [loginData, setLoginData] = useState({ login_name: '', password: '' });
  const [registerData, setRegisterData] = useState({
    first_name: '',
    last_name: '',
    location: '',
    description: '',
    occupation: '',
    login_name: '',
    password: '',
  });
  const [error, setError] = useState(null);

  const handleLogin = async () => {
    try {
      const response = await axios.post('http://localhost:3000/admin/login', loginData, { withCredentials: true });
      onLoginSuccess(response.data.user);
    } catch (err) {
      setError("Login failed. Check credentials.");
    }
  };

  const handleRegister = async () => {
    try {
      const response = await axios.post('http://localhost:3000/user', registerData, { withCredentials: true });
      onRegisterSuccess(response.data); // Update state in PhotoShare after registration
    } catch (err) {
      setError("Registration failed. Username may already be taken.");
    }
  };

  const handleInputChange = (event, isLogin = true) => {
    const { name, value } = event.target;
    if (isLogin) {
      setLoginData({ ...loginData, [name]: value });
    } else {
      setRegisterData({ ...registerData, [name]: value });
    }
  };

  return (
    <Paper style={{ padding: '2rem', maxWidth: '600px', margin: '2rem auto' }}>
      <Typography variant="h5" align="center">Login</Typography>
      <Grid container spacing={2}>
        <Grid item xs={12}>
          <TextField
            label="Login Name"
            name="login_name"
            fullWidth
            value={loginData.login_name}
            onChange={(e) => handleInputChange(e, true)}
          />
        </Grid>
        <Grid item xs={12}>
          <TextField
            label="Password"
            name="password"
            type="password"
            fullWidth
            value={loginData.password}
            onChange={(e) => handleInputChange(e, true)}
          />
        </Grid>
        <Grid item xs={12}>
          <Button variant="contained" color="primary" onClick={handleLogin} fullWidth>Login</Button>
        </Grid>
      </Grid>

      <Typography variant="h5" align="center" style={{ marginTop: '2rem' }}>Register</Typography>
      <Grid container spacing={2}>
        {['first_name', 'last_name', 'location', 'description', 'occupation', 'login_name', 'password'].map((field, idx) => (
          <Grid item xs={12} key={idx}>
            <TextField
              label={field.replace('_', ' ').toUpperCase()}
              name={field}
              type={field === 'password' ? 'password' : 'text'}
              fullWidth
              value={registerData[field]}
              onChange={(e) => handleInputChange(e, false)}
            />
          </Grid>
        ))}
        <Grid item xs={12}>
          <Button variant="contained" color="primary" onClick={handleRegister} fullWidth>Register</Button>
        </Grid>
      </Grid>

      {error && (
        <Typography variant="body1" color="error" align="center" style={{ marginTop: '1rem' }}>{error}</Typography>
      )}
    </Paper>
  );
}

export default LoginRegister;
