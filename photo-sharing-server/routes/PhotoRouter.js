const express = require("express");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");
const mongoose = require("mongoose");
const Photo = require("../db/photoModel");
const User = require("../db/userModel");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

const IMAGES_DIR = path.join(__dirname, "..", "images");
const ALLOWED_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".gif", ".webp"]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 15 * 1024 * 1024, // 15 MB
  },
});

/**
 * GET /photosOfUser/:id
 * Return all photos of user :id with minimal commenter user info assembled cleanly.
 */
async function getPhotosOfUserHandler(request, response) {
  try {
    const { id } = request.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return response.status(400).send("Invalid user ID format.");
    }

    const userExists = await User.exists({ _id: id });
    if (!userExists) {
      return response.status(400).send(`User with ID ${id} not found.`);
    }

    const photos = await Photo.find({ user_id: id }).lean();

    const commenterIdSet = new Set();
    photos.forEach((photo) => {
      if (Array.isArray(photo.comments)) {
        photo.comments.forEach((c) => {
          if (c.user_id) {
            commenterIdSet.add(String(c.user_id));
          }
        });
      }
    });

    const commenters =
      commenterIdSet.size > 0
        ? await User.find({ _id: { $in: Array.from(commenterIdSet) } })
            .select("_id first_name last_name")
            .lean()
        : [];

    const userMap = {};
    commenters.forEach((u) => {
      userMap[String(u._id)] = {
        _id: u._id,
        first_name: u.first_name,
        last_name: u.last_name,
      };
    });

    const formattedPhotos = photos.map((photo) => ({
      _id: photo._id,
      user_id: photo.user_id,
      file_name: photo.file_name,
      date_time: photo.date_time,
      comments: (photo.comments || []).map((c) => ({
        _id: c._id,
        comment: c.comment,
        date_time: c.date_time,
        user: userMap[String(c.user_id)] || {
          _id: c.user_id,
          first_name: "Unknown",
          last_name: "User",
        },
      })),
    }));

    return response.status(200).json(formattedPhotos);
  } catch (error) {
    console.error("Error in GET /photosOfUser/:id:", error);
    return response.status(400).send("Unable to fetch photos for user.");
  }
}

/**
 * POST /commentsOfPhoto/:photo_id
 * Add a comment by the currently logged-in user to the specified photo.
 */
async function addCommentToPhotoHandler(request, response) {
  try {
    const { photo_id } = request.params;
    if (!mongoose.Types.ObjectId.isValid(photo_id)) {
      return response.status(400).send("Invalid photo ID format.");
    }

    const commentText =
      request.body && typeof request.body.comment === "string"
        ? request.body.comment.trim()
        : "";
    if (!commentText) {
      return response.status(400).send("Comment text cannot be empty.");
    }

    const photo = await Photo.findById(photo_id);
    if (!photo) {
      return response.status(400).send(`Photo with ID ${photo_id} not found.`);
    }

    const author = await User.findById(request.userId)
      .select("_id first_name last_name")
      .lean();
    if (!author) {
      return response.status(401).send("Logged-in user not found.");
    }

    photo.comments.push({
      comment: commentText,
      date_time: new Date(),
      user_id: author._id,
    });
    await photo.save();

    const savedComment = photo.comments[photo.comments.length - 1];
    return response.status(200).json({
      _id: savedComment._id,
      comment: savedComment.comment,
      date_time: savedComment.date_time,
      user: {
        _id: author._id,
        first_name: author.first_name,
        last_name: author.last_name,
      },
    });
  } catch (error) {
    console.error("Error in POST /commentsOfPhoto/:photo_id:", error);
    return response.status(500).send("Error adding comment.");
  }
}

/**
 * POST /photos/new
 * Upload a new photo for the currently logged-in user.
 */
function uploadPhotoHandler(request, response) {
  upload.any()(request, response, async (uploadErr) => {
    if (uploadErr) {
      return response
        .status(400)
        .send(uploadErr.message || "Invalid file upload.");
    }

    try {
      const file =
        request.file ||
        (Array.isArray(request.files) && request.files.length > 0
          ? request.files[0]
          : null);

      if (!file || !file.buffer || file.buffer.length === 0) {
        return response.status(400).send("No photo file provided.");
      }

      if (file.mimetype && !file.mimetype.startsWith("image/")) {
        return response.status(400).send("Only image files are allowed.");
      }

      const rawExt = path.extname(file.originalname || "").toLowerCase();
      const ext = ALLOWED_EXTENSIONS.has(rawExt) ? rawExt : ".jpg";
      const uniqueName = `U${Date.now()}_${crypto.randomBytes(6).toString("hex")}${ext}`;

      await fs.promises.mkdir(IMAGES_DIR, { recursive: true });
      await fs.promises.writeFile(path.join(IMAGES_DIR, uniqueName), file.buffer);

      const newPhoto = await Photo.create({
        file_name: uniqueName,
        date_time: new Date(),
        user_id: request.userId,
        comments: [],
      });

      return response.status(200).json({
        _id: newPhoto._id,
        file_name: newPhoto.file_name,
        date_time: newPhoto.date_time,
        user_id: newPhoto.user_id,
        comments: [],
      });
    } catch (error) {
      console.error("Error in POST /photos/new:", error);
      return response.status(500).send("Error saving uploaded photo.");
    }
  });
}

router.get("/photosOfUser/:id", requireAuth, getPhotosOfUserHandler);
router.post("/commentsOfPhoto/:photo_id", requireAuth, addCommentToPhotoHandler);
router.post("/new", requireAuth, uploadPhotoHandler);

module.exports = {
  router,
  getPhotosOfUserHandler,
  addCommentToPhotoHandler,
  uploadPhotoHandler,
};
