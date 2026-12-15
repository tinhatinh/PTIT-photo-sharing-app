const express = require("express");
const mongoose = require("mongoose");
const User = require("../db/userModel");
const Photo = require("../db/photoModel");
const { hashPassword } = require("../utils/password");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

/**
 * POST /user
 * Register a new user account (unauthenticated).
 */
router.post("/", async (request, response) => {
  try {
    const {
      login_name,
      password,
      first_name,
      last_name,
      location = "",
      description = "",
      occupation = "",
    } = request.body || {};

    if (typeof login_name !== "string" || !login_name.trim()) {
      return response.status(400).send("Login name must be a non-empty string.");
    }
    if (typeof password !== "string" || !password.length) {
      return response.status(400).send("Password must be a non-empty string.");
    }
    if (typeof first_name !== "string" || !first_name.trim()) {
      return response.status(400).send("First name must be a non-empty string.");
    }
    if (typeof last_name !== "string" || !last_name.trim()) {
      return response.status(400).send("Last name must be a non-empty string.");
    }

    const trimmedLogin = login_name.trim();
    const existingUser = await User.findOne({ login_name: trimmedLogin }).lean();
    if (existingUser) {
      return response
        .status(400)
        .send(`Login name "${trimmedLogin}" already exists.`);
    }

    const newUser = await User.create({
      login_name: trimmedLogin,
      password: hashPassword(password),
      first_name: first_name.trim(),
      last_name: last_name.trim(),
      location: typeof location === "string" ? location.trim() : "",
      description: typeof description === "string" ? description.trim() : "",
      occupation: typeof occupation === "string" ? occupation.trim() : "",
    });

    return response.status(200).json({
      _id: newUser._id,
      login_name: newUser.login_name,
      first_name: newUser.first_name,
      last_name: newUser.last_name,
      location: newUser.location,
      description: newUser.description,
      occupation: newUser.occupation,
    });
  } catch (error) {
    console.error("Error in POST /user:", error);
    if (error.code === 11000) {
      return response.status(400).send("Login name already exists.");
    }
    return response.status(500).send("Internal server error creating user.");
  }
});

/**
 * GET /user/list
 * Return minimal user list (_id, first_name, last_name) for sidebar navigation.
 */
router.get("/list", requireAuth, async (request, response) => {
  try {
    const users = await User.find({})
      .select("_id first_name last_name")
      .lean();
    const result = users.map((u) => ({
      _id: u._id,
      first_name: u.first_name,
      last_name: u.last_name,
    }));
    return response.status(200).json(result);
  } catch (error) {
    console.error("Error in GET /user/list:", error);
    return response.status(500).send("Error fetching user list.");
  }
});

/**
 * GET /user/counts (also mounted at /userCounts)
 * Lab 2 Extra Credit: return photo and comment counts for every user.
 */
async function getUserCountsHandler(request, response) {
  try {
    const [users, photos] = await Promise.all([
      User.find({}).select("_id").lean(),
      Photo.find({}).select("user_id comments.user_id").lean(),
    ]);

    const counts = {};
    users.forEach((u) => {
      counts[String(u._id)] = { photoCount: 0, commentCount: 0 };
    });

    photos.forEach((photo) => {
      const ownerId = String(photo.user_id);
      if (!counts[ownerId]) {
        counts[ownerId] = { photoCount: 0, commentCount: 0 };
      }
      counts[ownerId].photoCount += 1;

      if (Array.isArray(photo.comments)) {
        photo.comments.forEach((c) => {
          const authorId = String(c.user_id);
          if (!counts[authorId]) {
            counts[authorId] = { photoCount: 0, commentCount: 0 };
          }
          counts[authorId].commentCount += 1;
        });
      }
    });

    return response.status(200).json(counts);
  } catch (error) {
    console.error("Error in GET /userCounts:", error);
    return response.status(500).send("Error fetching user counts.");
  }
}

router.get("/counts", requireAuth, getUserCountsHandler);

/**
 * GET /user/comments/:id (also mounted at /commentsOfUser/:id)
 * Lab 2 Extra Credit: return all comments authored by user :id with photo metadata.
 */
async function getCommentsOfUserHandler(request, response) {
  try {
    const { id } = request.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return response.status(400).send("Invalid user ID format.");
    }

    const userExists = await User.exists({ _id: id });
    if (!userExists) {
      return response.status(400).send(`User with ID ${id} not found.`);
    }

    const objectId = new mongoose.Types.ObjectId(id);
    const photosWithUserComments = await Photo.find({
      "comments.user_id": objectId,
    }).lean();

    const ownerIds = [
      ...new Set(photosWithUserComments.map((p) => String(p.user_id))),
    ];
    const owners = await User.find({ _id: { $in: ownerIds } })
      .select("_id first_name last_name")
      .lean();
    const ownerMap = {};
    owners.forEach((o) => {
      ownerMap[String(o._id)] = `${o.first_name} ${o.last_name}`;
    });

    const userComments = [];
    photosWithUserComments.forEach((photo) => {
      (photo.comments || []).forEach((c) => {
        if (String(c.user_id) === String(id)) {
          userComments.push({
            _id: c._id,
            comment: c.comment,
            date_time: c.date_time,
            photo_id: photo._id,
            photo_file_name: photo.file_name,
            photo_owner_id: photo.user_id,
            photo_owner_name: ownerMap[String(photo.user_id)] || "Unknown User",
          });
        }
      });
    });

    userComments.sort(
      (a, b) => new Date(b.date_time).getTime() - new Date(a.date_time).getTime()
    );

    return response.status(200).json(userComments);
  } catch (error) {
    console.error("Error in GET /commentsOfUser/:id:", error);
    return response.status(500).send("Error fetching comments of user.");
  }
}

router.get("/comments/:id", requireAuth, getCommentsOfUserHandler);

/**
 * GET /user/:id
 * Return detailed information for a specific user (excluding sensitive fields).
 */
router.get("/:id", requireAuth, async (request, response) => {
  try {
    const { id } = request.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return response.status(400).send("Invalid user ID format.");
    }

    const user = await User.findById(id)
      .select("_id first_name last_name location description occupation")
      .lean();

    if (!user) {
      return response.status(400).send(`User with ID ${id} not found.`);
    }

    return response.status(200).json({
      _id: user._id,
      first_name: user.first_name,
      last_name: user.last_name,
      location: user.location,
      description: user.description,
      occupation: user.occupation,
    });
  } catch (error) {
    console.error("Error in GET /user/:id:", error);
    return response.status(400).send("Invalid user ID.");
  }
});

module.exports = {
  router,
  getUserCountsHandler,
  getCommentsOfUserHandler,
};
