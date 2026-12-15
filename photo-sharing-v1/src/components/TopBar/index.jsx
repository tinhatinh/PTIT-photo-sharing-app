import React, { useState } from "react";
import {
  Alert,
  AppBar,
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Toolbar,
  Typography,
} from "@mui/material";
import AddAPhotoIcon from "@mui/icons-material/AddAPhoto";
import LogoutIcon from "@mui/icons-material/Logout";

import { apiUpload } from "../../lib/fetchModelData";
import "./styles.css";

const AUTHOR_NAME = "B23DCAT040 - Phan Thành Danh";

/**
 * TopBar component - Displays author/app title on the left,
 * and login status, Advanced Features checkbox, Add Photo button,
 * context title, and Logout button on the right.
 */
function TopBar({
  appContext,
  currentUser,
  advancedFeatures,
  onToggleAdvancedFeatures,
  onLogout,
  onPhotoUploaded,
}) {
  const [uploadOpen, setUploadOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [uploading, setUploading] = useState(false);

  const handleOpenUpload = () => {
    setUploadError("");
    setSelectedFile(null);
    setPreviewUrl("");
    setUploadOpen(true);
  };

  const handleCloseUpload = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setUploadOpen(false);
    setSelectedFile(null);
    setPreviewUrl("");
    setUploadError("");
  };

  const handleFileChange = (event) => {
    const file = event.target.files && event.target.files[0];
    setUploadError("");
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    if (!file) {
      setSelectedFile(null);
      setPreviewUrl("");
      return;
    }
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleUploadSubmit = async () => {
    if (!selectedFile) {
      setUploadError("Please select an image file to upload.");
      return;
    }

    setUploading(true);
    setUploadError("");
    try {
      const formData = new FormData();
      formData.append("uploadedphoto", selectedFile);
      const createdPhoto = await apiUpload("/photos/new", formData);
      handleCloseUpload();
      if (onPhotoUploaded) {
        onPhotoUploaded(createdPhoto);
      }
    } catch (error) {
      setUploadError(error.message || "Failed to upload photo.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <>
      <AppBar className="topbar-appBar" position="fixed">
        <Toolbar className="topbar-toolbar">
          <Typography variant="h6" color="inherit" noWrap>
            {AUTHOR_NAME}
          </Typography>

          {currentUser ? (
            <Box className="topbar-right">
              {appContext && (
                <Typography
                  variant="subtitle1"
                  color="inherit"
                  sx={{ fontWeight: 500, mr: 1 }}
                >
                  {appContext}
                </Typography>
              )}

              <FormControlLabel
                control={
                  <Checkbox
                    checked={advancedFeatures}
                    onChange={(e) => onToggleAdvancedFeatures(e.target.checked)}
                    sx={{
                      color: "white",
                      "&.Mui-checked": { color: "#ffeb3b" },
                    }}
                    size="small"
                  />
                }
                label={
                  <Typography variant="body2" color="inherit">
                    Enable Advanced Features
                  </Typography>
                }
                sx={{ mr: 0 }}
              />

              <Button
                variant="contained"
                color="secondary"
                size="small"
                startIcon={<AddAPhotoIcon />}
                onClick={handleOpenUpload}
              >
                Add Photo
              </Button>

              <Typography variant="body1" color="inherit" sx={{ fontWeight: 500 }}>
                Hi {currentUser.first_name}
              </Typography>

              <Button
                variant="outlined"
                color="inherit"
                size="small"
                startIcon={<LogoutIcon />}
                onClick={onLogout}
              >
                Logout
              </Button>
            </Box>
          ) : (
            <Typography variant="h6" color="inherit">
              Please Login
            </Typography>
          )}
        </Toolbar>
      </AppBar>

      <Dialog
        open={uploadOpen}
        onClose={handleCloseUpload}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Upload a New Photo</DialogTitle>
        <DialogContent dividers>
          {uploadError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {uploadError}
            </Alert>
          )}
          <Button variant="outlined" component="label">
            Choose Image File
            <input
              type="file"
              accept="image/*"
              hidden
              onChange={handleFileChange}
            />
          </Button>
          {selectedFile && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              Selected: {selectedFile.name}
            </Typography>
          )}
          {previewUrl && (
            <img
              src={previewUrl}
              alt="Preview"
              className="topbar-preview-image"
            />
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseUpload} disabled={uploading}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleUploadSubmit}
            disabled={uploading || !selectedFile}
          >
            {uploading ? "Uploading..." : "Upload Photo"}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

export default TopBar;
