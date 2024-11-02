import React, { useState } from 'react';
import {
  Button,
  Box,
  TextField,
  Alert
} from '@mui/material';
import './LoginRegister.css';
import axios from 'axios';

const LoginRegister = ({ onLoginSuccess }) => {
  const [loginName, setLoginName] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [occupation, setOccupation] = useState('');
  const [passwordRepeat, setPasswordRepeat] = useState('');
  const [showLoginError, setShowLoginError] = useState(false);
  const [showRegistrationError, setShowRegistrationError] = useState(false);
  const [showRegistrationSuccess, setShowRegistrationSuccess] = useState(false);
  const [showRegistration, setShowRegistration] = useState(false);

  const toggleRegistration = () => setShowRegistration(!showRegistration);

  const handleLogin = async (e) => {
    e.preventDefault();
    setShowLoginError(false);
    try {
      const response = await axios.post('/admin/login', { login_name: loginName, password });
      if (response.status === 200) {
        onLoginSuccess(response.data.user);
      }
    } catch (error) {
      setShowLoginError(true);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault(); // Prevent the default form submission behavior
    setShowRegistrationError(false);
    setShowRegistrationSuccess(false);

    if (password !== passwordRepeat) {
      setShowRegistrationError(true);
      return;
    }

    try {
      const response = await axios.post('/user', {
        first_name: firstName,
        last_name: lastName,
        location,
        description,
        occupation,
        login_name: loginName,
        password
      });
      setShowRegistrationSuccess(true);
      setShowRegistration(false);
      onLoginSuccess(response.data);
    } catch (error) {
      setShowRegistrationError(true);
    }
  };

  return (
    <div className="login-register-container">
      <Box component="form" autoComplete="off" onSubmit={handleLogin}>
        {showLoginError && <Alert severity="error">Login Failed</Alert>}
        {showRegistrationError && <Alert severity="error">Registration Failed</Alert>}
        {showRegistrationSuccess && <Alert severity="success">Registration Succeeded</Alert>}
        
        {/* Login Fields */}
        {!showRegistration && (
          <>
            <TextField
              id="login_name"
              label="Login Name"
              variant="outlined"
              fullWidth
              margin="normal"
              required
              value={loginName}
              onChange={(e) => setLoginName(e.target.value)}
            />
            <TextField
              id="password"
              label="Password"
              variant="outlined"
              fullWidth
              margin="normal"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <Box mb={2}>
              <Button type="submit" variant="contained">
                Login
              </Button>
            </Box>
            <Button variant="outlined" onClick={toggleRegistration}>
              New User Register
            </Button>
          </>
        )}

        {/* Registration Fields */}
        {showRegistration && (
          <Box mt={2}>
            <TextField
              id="login_name"
              label="Login Name"
              variant="outlined"
              fullWidth
              margin="normal"
              required
              value={loginName}
              onChange={(e) => setLoginName(e.target.value)}
            />
            <TextField
              id="password"
              label="Password"
              variant="outlined"
              fullWidth
              margin="normal"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <TextField
              id="password_repeat"
              label="Repeat Password"
              variant="outlined"
              fullWidth
              margin="normal"
              type="password"
              required
              value={passwordRepeat}
              onChange={(e) => setPasswordRepeat(e.target.value)}
            />
            <TextField
              id="first_name"
              label="First Name"
              variant="outlined"
              fullWidth
              margin="normal"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
            />
            <TextField
              id="last_name"
              label="Last Name"
              variant="outlined"
              fullWidth
              margin="normal"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
            />
            <TextField
              id="location"
              label="Location"
              variant="outlined"
              fullWidth
              margin="normal"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
            <TextField
              id="description"
              label="Description"
              variant="outlined"
              multiline
              rows={4}
              fullWidth
              margin="normal"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <TextField
              id="occupation"
              label="Occupation"
              variant="outlined"
              fullWidth
              margin="normal"
              value={occupation}
              onChange={(e) => setOccupation(e.target.value)}
            />
            <Button variant="contained" onClick={handleRegister}>
              Register Me
            </Button>
          </Box>
        )}
      </Box>
    </div>
  );
};

export default LoginRegister;
