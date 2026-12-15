import React, { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Card,
  CircularProgress,
  Typography,
} from "@mui/material";
import { useNavigate, useParams } from "react-router-dom";

import fetchModel, { getImageUrl } from "../../lib/fetchModelData";
import { formatDateTime } from "../../lib/formatDate";
import "./styles.css";

/**
 * UserComments component (Lab 2 Extra Credit) -
 * Displays all comments authored by a user alongside a thumbnail of each photo.
 * Clicking a comment or thumbnail navigates to that photo's view.
 */
function UserComments({ advancedFeatures, onContextChange }) {
  const { userId } = useParams();
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    Promise.all([
      fetchModel(`/user/${userId}`),
      fetchModel(`/commentsOfUser/${userId}`),
    ])
      .then(([userData, commentsData]) => {
        if (!cancelled) {
          setUser(userData);
          setComments(Array.isArray(commentsData) ? commentsData : []);
          if (onContextChange && userData) {
            onContextChange(
              `Comments by ${userData.first_name} ${userData.last_name}`
            );
          }
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || "Unable to load comments.");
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

  const handleOpenPhoto = (item) => {
    if (advancedFeatures) {
      navigate(`/photos/${item.photo_owner_id}/${item.photo_id}`);
    } else {
      navigate(`/photos/${item.photo_owner_id}#photo-${item.photo_id}`);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return <Alert severity="error">{error}</Alert>;
  }

  if (comments.length === 0) {
    return (
      <Box className="user-comments-container">
        <Alert severity="info">
          {user
            ? `${user.first_name} ${user.last_name} has not authored any comments yet.`
            : "No comments found."}
        </Alert>
      </Box>
    );
  }

  return (
    <Box className="user-comments-container">
      <Typography variant="h6">
        Comments by {user ? `${user.first_name} ${user.last_name}` : "User"} (
        {comments.length})
      </Typography>

      {comments.map((item) => (
        <Card
          key={item._id}
          variant="outlined"
          className="user-comment-card"
          onClick={() => handleOpenPhoto(item)}
        >
          <img
            src={getImageUrl(item.photo_file_name)}
            alt={`Thumbnail by ${item.photo_owner_name}`}
            className="user-comment-thumbnail"
          />
          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <Typography variant="caption" color="text.secondary" display="block">
              On {item.photo_owner_name}&apos;s photo &bull;{" "}
              {formatDateTime(item.date_time)}
            </Typography>
            <Typography variant="body1" sx={{ mt: 0.5, whiteSpace: "pre-wrap" }}>
              {item.comment}
            </Typography>
          </Box>
        </Card>
      ))}
    </Box>
  );
}

export default UserComments;
