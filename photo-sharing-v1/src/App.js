import "./App.css";

import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Box,
  CircularProgress,
  Grid,
  Paper,
  Snackbar,
} from "@mui/material";
import {
  BrowserRouter as Router,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";

import TopBar from "./components/TopBar";
import UserDetail from "./components/UserDetail";
import UserList from "./components/UserList";
import UserPhotos from "./components/UserPhotos";
import UserComments from "./components/UserComments";
import LoginRegister from "./components/LoginRegister";
import fetchModel, {
  apiPost,
  clearAuthToken,
  setUnauthorizedHandler,
} from "./lib/fetchModelData";

function PhotoSharingLayout() {
  const [currentUser, setCurrentUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [appContext, setAppContext] = useState("");
  const [advancedFeatures, setAdvancedFeatures] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [snackbar, setSnackbar] = useState({ open: false, message: "" });

  const navigate = useNavigate();
  const location = useLocation();

  const handleDataChange = useCallback(() => {
    setRefreshKey((prev) => prev + 1);
  }, []);

  // Handle global 401 responses by clearing auth state
  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearAuthToken();
      setCurrentUser(null);
      setAppContext("");
    });
    return () => {
      setUnauthorizedHandler(null);
    };
  }, []);

  // Restore session on page refresh so deep links remain intact
  useEffect(() => {
    let cancelled = false;
    fetchModel("/admin/session")
      .then((user) => {
        if (!cancelled && user && user._id) {
          setCurrentUser(user);
        }
      })
      .catch(() => {
        if (!cancelled) {
          clearAuthToken();
          setCurrentUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setAuthChecked(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleLoginSuccess = useCallback(
    (user) => {
      setCurrentUser(user);
      setRefreshKey((prev) => prev + 1);
      navigate(`/users/${user._id}`, { replace: true });
    },
    [navigate]
  );

  const handleLogout = useCallback(async () => {
    try {
      await apiPost("/admin/logout", {});
    } catch (error) {
      // Clear client state even if server session already expired
    } finally {
      clearAuthToken();
      setCurrentUser(null);
      setAppContext("");
      setAdvancedFeatures(false);
      navigate("/login-register", { replace: true });
    }
  }, [navigate]);

  const handleToggleAdvancedFeatures = useCallback(
    (enabled) => {
      setAdvancedFeatures(enabled);
      if (!enabled) {
        // Strip /:photoId when returning to all-photos view
        const match = location.pathname.match(/^\/photos\/([^/]+)\/[^/]+$/);
        if (match) {
          navigate(`/photos/${match[1]}`, { replace: true });
        }
      }
    },
    [location.pathname, navigate]
  );

  const handlePhotoUploaded = useCallback(
    (createdPhoto) => {
      setRefreshKey((prev) => prev + 1);
      setSnackbar({ open: true, message: "Photo uploaded successfully!" });
      if (currentUser) {
        if (advancedFeatures && createdPhoto && createdPhoto._id) {
          navigate(`/photos/${currentUser._id}/${createdPhoto._id}`);
        } else {
          navigate(`/photos/${currentUser._id}`);
        }
      }
    },
    [currentUser, advancedFeatures, navigate]
  );

  if (!authChecked) {
    return (
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: "100vh",
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  return (
    <div>
      <Grid container spacing={2} sx={{ px: 1 }}>
        <Grid item xs={12}>
          <TopBar
            appContext={appContext}
            currentUser={currentUser}
            advancedFeatures={advancedFeatures}
            onToggleAdvancedFeatures={handleToggleAdvancedFeatures}
            onLogout={handleLogout}
            onPhotoUploaded={handlePhotoUploaded}
          />
        </Grid>
        <div className="main-topbar-buffer" />
        <Grid item xs={12} sm={3}>
          <Paper className="main-grid-item" elevation={2}>
            <UserList currentUser={currentUser} refreshKey={refreshKey} />
          </Paper>
        </Grid>
        <Grid item xs={12} sm={9}>
          <Paper className="main-grid-item" elevation={2}>
            {currentUser ? (
              <Routes>
                <Route
                  path="/users/:userId"
                  element={<UserDetail onContextChange={setAppContext} />}
                />
                <Route
                  path="/photos/:userId"
                  element={
                    <UserPhotos
                      advancedFeatures={advancedFeatures}
                      onEnableAdvancedFeatures={setAdvancedFeatures}
                      onContextChange={setAppContext}
                      refreshKey={refreshKey}
                      onDataChange={handleDataChange}
                    />
                  }
                />
                <Route
                  path="/photos/:userId/:photoId"
                  element={
                    <UserPhotos
                      advancedFeatures={advancedFeatures}
                      onEnableAdvancedFeatures={setAdvancedFeatures}
                      onContextChange={setAppContext}
                      refreshKey={refreshKey}
                      onDataChange={handleDataChange}
                    />
                  }
                />
                <Route
                  path="/comments/:userId"
                  element={
                    <UserComments
                      advancedFeatures={advancedFeatures}
                      onContextChange={setAppContext}
                    />
                  }
                />
                <Route
                  path="/users"
                  element={
                    <UserList
                      currentUser={currentUser}
                      refreshKey={refreshKey}
                      isMainView
                      onContextChange={setAppContext}
                    />
                  }
                />
                <Route
                  path="/login-register"
                  element={<Navigate to={`/users/${currentUser._id}`} replace />}
                />
                <Route
                  path="/"
                  element={<Navigate to={`/users/${currentUser._id}`} replace />}
                />
                <Route
                  path="*"
                  element={<Navigate to={`/users/${currentUser._id}`} replace />}
                />
              </Routes>
            ) : (
              <Routes>
                <Route
                  path="/login-register"
                  element={<LoginRegister onLoginSuccess={handleLoginSuccess} />}
                />
                <Route
                  path="*"
                  element={<Navigate to="/login-register" replace />}
                />
              </Routes>
            )}
          </Paper>
        </Grid>
      </Grid>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar({ open: false, message: "" })}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert
          onClose={() => setSnackbar({ open: false, message: "" })}
          severity="success"
          variant="filled"
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </div>
  );
}

const App = () => (
  <Router>
    <PhotoSharingLayout />
  </Router>
);

export default App;
