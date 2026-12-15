import React, { useEffect, useState } from "react";
import {
  Alert,
  Box,
  CircularProgress,
  Divider,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Tooltip,
  Typography,
} from "@mui/material";
import { useLocation, useNavigate } from "react-router-dom";

import fetchModel from "../../lib/fetchModelData";
import "./styles.css";

/**
 * UserList component - Sidebar navigation listing all users along with
 * green photo count bubbles and red comment count bubbles (Lab 2 Extra Credit).
 */
function UserList({ currentUser, refreshKey, isMainView, onContextChange }) {
  const [users, setUsers] = useState([]);
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (isMainView && onContextChange) {
      onContextChange("Users");
    }
  }, [isMainView, onContextChange]);

  useEffect(() => {
    if (!currentUser) {
      setUsers([]);
      setCounts({});
      setError("");
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError("");

    Promise.all([fetchModel("/user/list"), fetchModel("/userCounts")])
      .then(([userList, userCounts]) => {
        if (!cancelled) {
          setUsers(Array.isArray(userList) ? userList : []);
          setCounts(userCounts || {});
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || "Failed to load user list.");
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
  }, [currentUser, refreshKey]);

  if (!currentUser) {
    return (
      <Box sx={{ p: 1 }}>
        <Typography variant="subtitle1" fontWeight={600} gutterBottom>
          Users
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Please log in to view the list of users.
        </Typography>
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h6" sx={{ px: 1, pb: 1 }}>
        Users
      </Typography>
      <Divider />

      {loading && users.length === 0 && (
        <Box sx={{ display: "flex", justifyContent: "center", py: 3 }}>
          <CircularProgress size={24} />
        </Box>
      )}

      {error && (
        <Alert severity="error" sx={{ mt: 1 }}>
          {error}
        </Alert>
      )}

      <List component="nav" disablePadding>
        {users.map((item) => {
          const userCounts = counts[item._id] || {
            photoCount: 0,
            commentCount: 0,
          };
          const isSelected = location.pathname.includes(item._id);

          return (
            <React.Fragment key={item._id}>
              <ListItem
                disablePadding
                secondaryAction={
                  <Box className="user-list-bubbles">
                    <Tooltip title={`${userCounts.photoCount} photo(s)`}>
                      <button
                        type="button"
                        className="count-bubble count-bubble-photos"
                        aria-label={`Photos of ${item.first_name} ${item.last_name}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/photos/${item._id}`);
                        }}
                      >
                        {userCounts.photoCount}
                      </button>
                    </Tooltip>
                    <Tooltip title={`${userCounts.commentCount} comment(s) authored`}>
                      <button
                        type="button"
                        className="count-bubble count-bubble-comments"
                        aria-label={`Comments by ${item.first_name} ${item.last_name}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/comments/${item._id}`);
                        }}
                      >
                        {userCounts.commentCount}
                      </button>
                    </Tooltip>
                  </Box>
                }
              >
                <ListItemButton
                  selected={isSelected}
                  onClick={() => navigate(`/users/${item._id}`)}
                  sx={{ pr: 11 }}
                >
                  <ListItemText
                    primary={`${item.first_name} ${item.last_name}`}
                  />
                </ListItemButton>
              </ListItem>
              <Divider />
            </React.Fragment>
          );
        })}
      </List>
    </Box>
  );
}

export default UserList;
