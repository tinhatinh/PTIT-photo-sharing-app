import React, { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Divider,
  Link,
  TextField,
  Typography,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import SendIcon from "@mui/icons-material/Send";
import {
  Link as RouterLink,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";

import fetchModel, { apiPost, getImageUrl } from "../../lib/fetchModelData";
import { formatDateTime } from "../../lib/formatDate";
import "./styles.css";

/**
 * UserPhotos component - Displays a user's photos and comments.
 * Supports both full list mode and single-photo stepper mode (Lab 1 Extra Credit),
 * as well as adding new comments directly on any photo (Final Project Problem 2).
 */
function UserPhotos({
  advancedFeatures,
  onEnableAdvancedFeatures,
  onContextChange,
  refreshKey,
  onDataChange,
}) {
  const { userId, photoId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [user, setUser] = useState(null);
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [commentInputs, setCommentInputs] = useState({});
  const [commentErrors, setCommentErrors] = useState({});
  const [submittingPhotoId, setSubmittingPhotoId] = useState(null);

  // If entering via deep link to a specific photo (/photos/:userId/:photoId),
  // automatically activate Advanced Features so the stepper works as expected.
  useEffect(() => {
    if (photoId && !advancedFeatures && onEnableAdvancedFeatures) {
      onEnableAdvancedFeatures(true);
    }
  }, [photoId, advancedFeatures, onEnableAdvancedFeatures]);

  // Fetch user profile and user's photos from the backend server
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    Promise.all([
      fetchModel(`/user/${userId}`),
      fetchModel(`/photosOfUser/${userId}`),
    ])
      .then(([userData, photosData]) => {
        if (!cancelled) {
          setUser(userData);
          setPhotos(Array.isArray(photosData) ? photosData : []);
          if (onContextChange && userData) {
            onContextChange(
              `Photos of ${userData.first_name} ${userData.last_name}`
            );
          }
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || "Unable to load photos.");
          setPhotos([]);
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
  }, [userId, refreshKey, onContextChange]);

  // When Advanced Features is enabled without a photoId in URL, deep-link to the first photo.
  useEffect(() => {
    if (!loading && advancedFeatures && !photoId && photos.length > 0) {
      navigate(`/photos/${userId}/${photos[0]._id}`, { replace: true });
    }
  }, [loading, advancedFeatures, photoId, photos, userId, navigate]);

  // Scroll to anchored photo when navigating from UserComments in normal mode.
  useEffect(() => {
    if (!loading && !advancedFeatures && location.hash) {
      const targetId = location.hash.slice(1);
      const element = document.getElementById(targetId);
      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  }, [loading, advancedFeatures, location.hash, photos]);

  const handleCommentChange = (targetPhotoId, value) => {
    setCommentInputs((prev) => ({ ...prev, [targetPhotoId]: value }));
    if (commentErrors[targetPhotoId]) {
      setCommentErrors((prev) => ({ ...prev, [targetPhotoId]: "" }));
    }
  };

  const handleAddComment = async (event, targetPhotoId) => {
    event.preventDefault();
    const text = (commentInputs[targetPhotoId] || "").trim();
    if (!text) {
      setCommentErrors((prev) => ({
        ...prev,
        [targetPhotoId]: "Comment cannot be empty.",
      }));
      return;
    }

    setSubmittingPhotoId(targetPhotoId);
    setCommentErrors((prev) => ({ ...prev, [targetPhotoId]: "" }));
    try {
      const newComment = await apiPost(`/commentsOfPhoto/${targetPhotoId}`, {
        comment: text,
      });

      setPhotos((prevPhotos) =>
        prevPhotos.map((p) =>
          p._id === targetPhotoId
            ? { ...p, comments: [...(p.comments || []), newComment] }
            : p
        )
      );
      setCommentInputs((prev) => ({ ...prev, [targetPhotoId]: "" }));
      if (onDataChange) {
        onDataChange();
      }
    } catch (err) {
      setCommentErrors((prev) => ({
        ...prev,
        [targetPhotoId]: err.message || "Failed to add comment.",
      }));
    } finally {
      setSubmittingPhotoId(null);
    }
  };

  const renderPhotoCard = (photo) => {
    const comments = photo.comments || [];
    const draft = commentInputs[photo._id] || "";
    const draftError = commentErrors[photo._id] || "";

    return (
      <Card
        key={photo._id}
        id={`photo-${photo._id}`}
        variant="outlined"
        sx={{ overflow: "hidden" }}
      >
        <img
          src={getImageUrl(photo.file_name)}
          alt={`Uploaded by ${user ? `${user.first_name} ${user.last_name}` : "user"}`}
          className="photo-card-image"
        />
        <CardContent>
          <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
            Posted on {formatDateTime(photo.date_time)}
          </Typography>

          <Divider sx={{ my: 1.5 }} />

          <Typography variant="subtitle2" gutterBottom>
            Comments ({comments.length})
          </Typography>

          {comments.length === 0 ? (
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              No comments yet. Be the first to comment!
            </Typography>
          ) : (
            comments.map((c) => (
              <Box key={c._id} className="comment-item">
                <Box className="comment-header">
                  <Link
                    component={RouterLink}
                    to={`/users/${c.user._id}`}
                    underline="hover"
                    fontWeight={600}
                  >
                    {c.user.first_name} {c.user.last_name}
                  </Link>
                  <Typography variant="caption" color="text.secondary">
                    {formatDateTime(c.date_time)}
                  </Typography>
                </Box>
                <Typography variant="body2" sx={{ whiteSpace: "pre-wrap" }}>
                  {c.comment}
                </Typography>
              </Box>
            ))
          )}

          {draftError && (
            <Alert severity="error" sx={{ mt: 1 }}>
              {draftError}
            </Alert>
          )}

          <Box
            component="form"
            className="comment-form"
            onSubmit={(e) => handleAddComment(e, photo._id)}
          >
            <TextField
              size="small"
              fullWidth
              placeholder="Write a comment..."
              value={draft}
              onChange={(e) => handleCommentChange(photo._id, e.target.value)}
              disabled={submittingPhotoId === photo._id}
            />
            <Button
              type="submit"
              variant="contained"
              endIcon={<SendIcon />}
              disabled={submittingPhotoId === photo._id}
              sx={{ whiteSpace: "nowrap" }}
            >
              {submittingPhotoId === photo._id ? "Posting..." : "Post"}
            </Button>
          </Box>
        </CardContent>
      </Card>
    );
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

  if (photos.length === 0) {
    return (
      <Box className="user-photos-container">
        <Alert severity="info">
          {user
            ? `${user.first_name} ${user.last_name} has not uploaded any photos yet.`
            : "No photos available."}
        </Alert>
      </Box>
    );
  }

  // Advanced Features: single photo stepper with deep-linkable URLs
  if (advancedFeatures) {
    const matchedIndex = photoId
      ? photos.findIndex((p) => p._id === photoId)
      : 0;
    const currentIndex = matchedIndex >= 0 ? matchedIndex : 0;
    const currentPhoto = photos[currentIndex];
    const isFirst = currentIndex === 0;
    const isLast = currentIndex === photos.length - 1;

    return (
      <Box className="user-photos-container">
        <Box className="stepper-bar">
          <Button
            variant="outlined"
            startIcon={<ArrowBackIcon />}
            disabled={isFirst}
            onClick={() =>
              navigate(`/photos/${userId}/${photos[currentIndex - 1]._id}`)
            }
          >
            Previous
          </Button>

          <Typography variant="subtitle1" fontWeight={600}>
            Photo {currentIndex + 1} of {photos.length}
          </Typography>

          <Button
            variant="outlined"
            endIcon={<ArrowForwardIcon />}
            disabled={isLast}
            onClick={() =>
              navigate(`/photos/${userId}/${photos[currentIndex + 1]._id}`)
            }
          >
            Next
          </Button>
        </Box>

        {renderPhotoCard(currentPhoto)}
      </Box>
    );
  }

  // Standard mode: show all photos of the user
  return (
    <Box className="user-photos-container">
      {photos.map((photo) => renderPhotoCard(photo))}
    </Box>
  );
}

export default UserPhotos;
