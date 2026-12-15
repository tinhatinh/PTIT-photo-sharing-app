import React, { useEffect, useState } from "react";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  Typography,
} from "@mui/material";
import PhotoLibraryIcon from "@mui/icons-material/PhotoLibrary";
import CommentIcon from "@mui/icons-material/Comment";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import WorkIcon from "@mui/icons-material/Work";
import { Link as RouterLink, useParams } from "react-router-dom";

import fetchModel from "../../lib/fetchModelData";
import "./styles.css";

/**
 * UserDetail component - Displays profile details for a user
 * and links to their photos and comments views.
 */
function UserDetail({ onContextChange }) {
  const { userId } = useParams();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    fetchModel(`/user/${userId}`)
      .then((data) => {
        if (!cancelled) {
          setUser(data);
          if (onContextChange) {
            onContextChange(`${data.first_name} ${data.last_name}`);
          }
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || "Unable to load user details.");
          setUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [userId, onContextChange]);

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error || !user) {
    return (
      <Alert severity="error">
        {error || "User not found."}
      </Alert>
    );
  }

  const initials = `${(user.first_name || "")[0] || ""}${(user.last_name || "")[0] || ""}`.toUpperCase();

  return (
    <Card variant="outlined" className="user-detail-card">
      <CardContent>
        <Box className="user-detail-header">
          <Avatar sx={{ width: 64, height: 64, bgcolor: "primary.main", fontSize: 24 }}>
            {initials}
          </Avatar>
          <Box>
            <Typography variant="h4" component="h1">
              {user.first_name} {user.last_name}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              User ID: {user._id}
            </Typography>
          </Box>
        </Box>

        <Box className="user-detail-meta">
          {user.location && (
            <Chip
              icon={<LocationOnIcon />}
              label={user.location}
              variant="outlined"
            />
          )}
          {user.occupation && (
            <Chip
              icon={<WorkIcon />}
              label={user.occupation}
              variant="outlined"
            />
          )}
        </Box>

        <Divider sx={{ my: 2 }} />

        <Typography variant="subtitle2" color="text.secondary" gutterBottom>
          About
        </Typography>
        <Typography variant="body1">
          {user.description || "No description provided."}
        </Typography>
      </CardContent>

      <CardActions sx={{ px: 2, pb: 2, gap: 1 }}>
        <Button
          component={RouterLink}
          to={`/photos/${user._id}`}
          variant="contained"
          startIcon={<PhotoLibraryIcon />}
        >
          View Photos
        </Button>
        <Button
          component={RouterLink}
          to={`/comments/${user._id}`}
          variant="outlined"
          startIcon={<CommentIcon />}
        >
          View Comments
        </Button>
      </CardActions>
    </Card>
  );
}

export default UserDetail;
