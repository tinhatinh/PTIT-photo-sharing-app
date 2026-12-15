import React, { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  Grid,
  TextField,
  Typography,
} from "@mui/material";

import { apiPost, setAuthToken } from "../../lib/fetchModelData";
import "./styles.css";

const INITIAL_REGISTER_STATE = {
  login_name: "",
  password: "",
  confirm_password: "",
  first_name: "",
  last_name: "",
  location: "",
  occupation: "",
  description: "",
};

/**
 * LoginRegister component - Handles user authentication (login)
 * and new account registration with password verification.
 */
function LoginRegister({ onLoginSuccess }) {
  const [loginName, setLoginName] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [regForm, setRegForm] = useState(INITIAL_REGISTER_STATE);
  const [regError, setRegError] = useState("");
  const [regSuccess, setRegSuccess] = useState("");
  const [registering, setRegistering] = useState(false);

  const handleLoginSubmit = async (event) => {
    event.preventDefault();
    setLoginError("");

    if (!loginName.trim()) {
      setLoginError("Please enter your login name.");
      return;
    }
    if (!loginPassword) {
      setLoginError("Please enter your password.");
      return;
    }

    setLoggingIn(true);
    try {
      const userData = await apiPost("/admin/login", {
        login_name: loginName.trim(),
        password: loginPassword,
      });
      if (userData.token) {
        setAuthToken(userData.token);
      }
      onLoginSuccess(userData);
    } catch (error) {
      setLoginError(error.message || "Invalid login name or password.");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleRegChange = (field) => (event) => {
    setRegForm((prev) => ({ ...prev, [field]: event.target.value }));
  };

  const handleRegisterSubmit = async (event) => {
    event.preventDefault();
    setRegError("");
    setRegSuccess("");

    if (!regForm.login_name.trim()) {
      setRegError("Login name is required.");
      return;
    }
    if (!regForm.password) {
      setRegError("Password is required.");
      return;
    }
    if (regForm.password !== regForm.confirm_password) {
      setRegError("Passwords do not match. Please enter identical passwords.");
      return;
    }
    if (!regForm.first_name.trim()) {
      setRegError("First name is required.");
      return;
    }
    if (!regForm.last_name.trim()) {
      setRegError("Last name is required.");
      return;
    }

    setRegistering(true);
    try {
      const created = await apiPost("/user", {
        login_name: regForm.login_name.trim(),
        password: regForm.password,
        first_name: regForm.first_name.trim(),
        last_name: regForm.last_name.trim(),
        location: regForm.location.trim(),
        occupation: regForm.occupation.trim(),
        description: regForm.description.trim(),
      });
      setRegSuccess(
        `Account "${created.login_name}" registered successfully! You can now log in.`
      );
      setRegForm(INITIAL_REGISTER_STATE);
    } catch (error) {
      setRegError(error.message || "Registration failed.");
    } finally {
      setRegistering(false);
    }
  };

  return (
    <Box className="login-register-container">
      <Grid container spacing={3}>
        {/* Login Section */}
        <Grid item xs={12} md={5}>
          <Card variant="outlined" className="login-register-card">
            <CardContent>
              <Typography variant="h5" gutterBottom>
                Login
              </Typography>
              <Divider sx={{ mb: 2 }} />
              {loginError && (
                <Alert severity="error" sx={{ mb: 2 }}>
                  {loginError}
                </Alert>
              )}
              <Box component="form" onSubmit={handleLoginSubmit} noValidate>
                <TextField
                  label="Login Name"
                  fullWidth
                  required
                  margin="normal"
                  value={loginName}
                  onChange={(e) => setLoginName(e.target.value)}
                  autoComplete="username"
                />
                <TextField
                  label="Password"
                  type="password"
                  fullWidth
                  required
                  margin="normal"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  autoComplete="current-password"
                />
                <Button
                  type="submit"
                  variant="contained"
                  color="primary"
                  fullWidth
                  size="large"
                  disabled={loggingIn}
                  sx={{ mt: 2 }}
                >
                  {loggingIn ? "Logging in..." : "Login"}
                </Button>
              </Box>
              <Box sx={{ mt: 3, p: 1.5, bgcolor: "#f5f7fa", borderRadius: 1 }}>
                <Typography variant="caption" color="text.secondary" display="block">
                  Seeded demo accounts (password: <strong>weak</strong>):
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  malcolm, ripley, took, kenobi, ludgate, ousterhout
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Registration Section */}
        <Grid item xs={12} md={7}>
          <Card variant="outlined" className="login-register-card">
            <CardContent>
              <Typography variant="h5" gutterBottom>
                Register New User
              </Typography>
              <Divider sx={{ mb: 2 }} />
              {regError && (
                <Alert severity="error" sx={{ mb: 2 }}>
                  {regError}
                </Alert>
              )}
              {regSuccess && (
                <Alert severity="success" sx={{ mb: 2 }}>
                  {regSuccess}
                </Alert>
              )}
              <Box component="form" onSubmit={handleRegisterSubmit} noValidate>
                <Grid container spacing={2}>
                  <Grid item xs={12}>
                    <TextField
                      label="Login Name"
                      fullWidth
                      required
                      size="small"
                      value={regForm.login_name}
                      onChange={handleRegChange("login_name")}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      label="Password"
                      type="password"
                      fullWidth
                      required
                      size="small"
                      value={regForm.password}
                      onChange={handleRegChange("password")}
                      autoComplete="new-password"
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      label="Confirm Password"
                      type="password"
                      fullWidth
                      required
                      size="small"
                      value={regForm.confirm_password}
                      onChange={handleRegChange("confirm_password")}
                      autoComplete="new-password"
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      label="First Name"
                      fullWidth
                      required
                      size="small"
                      value={regForm.first_name}
                      onChange={handleRegChange("first_name")}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      label="Last Name"
                      fullWidth
                      required
                      size="small"
                      value={regForm.last_name}
                      onChange={handleRegChange("last_name")}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      label="Location"
                      fullWidth
                      size="small"
                      value={regForm.location}
                      onChange={handleRegChange("location")}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      label="Occupation"
                      fullWidth
                      size="small"
                      value={regForm.occupation}
                      onChange={handleRegChange("occupation")}
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <TextField
                      label="Description"
                      fullWidth
                      multiline
                      rows={2}
                      size="small"
                      value={regForm.description}
                      onChange={handleRegChange("description")}
                    />
                  </Grid>
                </Grid>

                <Button
                  type="submit"
                  variant="contained"
                  color="success"
                  fullWidth
                  size="large"
                  disabled={registering}
                  sx={{ mt: 2.5 }}
                >
                  {registering ? "Registering..." : "Register Me"}
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}

export default LoginRegister;
