const express = require("express");
const path = require("path");
const cors = require("cors");
const session = require("express-session");
require("dotenv").config();

const dbConnect = require("./db/dbConnect");
const SchemaInfo = require("./db/schemaInfo");
const { requireAuth } = require("./middleware/auth");
const AdminRouter = require("./routes/AdminRouter");
const {
  router: UserRouter,
  getUserCountsHandler,
  getCommentsOfUserHandler,
} = require("./routes/UserRouter");
const {
  router: PhotoRouter,
  getPhotosOfUserHandler,
  addCommentToPhotoHandler,
  uploadPhotoHandler,
} = require("./routes/PhotoRouter");

function createApp() {
  const app = express();

  app.set("trust proxy", 1);

  app.use(
    cors({
      origin: true,
      credentials: true,
    })
  );

  app.use(express.json());

  app.use(
    session({
      secret:
        process.env.SESSION_SECRET || "photo-sharing-session-secret-change-me",
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        sameSite: process.env.COOKIE_SAMESITE || "lax",
        secure: process.env.COOKIE_SECURE === "true",
        maxAge: 24 * 60 * 60 * 1000,
      },
    })
  );

  // Serve static photo images
  app.use("/images", express.static(path.join(__dirname, "images")));

  // Health check
  app.get("/", (request, response) => {
    response.send({ message: "Hello from photo-sharing app API!" });
  });

  // SchemaInfo endpoint (protected)
  async function getSchemaInfoHandler(request, response) {
    try {
      const info = await SchemaInfo.findOne({}).lean();
      if (!info) {
        return response.status(404).send("SchemaInfo not found.");
      }
      return response.status(200).json(info);
    } catch (error) {
      console.error("Error in GET /test/info:", error);
      return response.status(500).send("Error fetching schema info.");
    }
  }

  app.get("/test/info", requireAuth, getSchemaInfoHandler);
  app.get("/api/test/info", requireAuth, getSchemaInfoHandler);

  // Auth routes (both root spec paths and /api/* aliases)
  app.use("/admin", AdminRouter);
  app.use("/api/admin", AdminRouter);

  // User routes (both root spec paths and /api/* aliases)
  app.use("/user", UserRouter);
  app.use("/api/user", UserRouter);
  app.get("/userCounts", requireAuth, getUserCountsHandler);
  app.get("/commentsOfUser/:id", requireAuth, getCommentsOfUserHandler);

  // Photo & Comment routes (both root spec paths and /api/* aliases)
  app.get("/photosOfUser/:id", requireAuth, getPhotosOfUserHandler);
  app.post("/commentsOfPhoto/:photo_id", requireAuth, addCommentToPhotoHandler);
  app.post("/photos/new", requireAuth, uploadPhotoHandler);
  app.use("/api/photo", PhotoRouter);
  app.post("/api/photos/new", requireAuth, uploadPhotoHandler);

  return app;
}

const app = createApp();

if (require.main === module) {
  const PORT = process.env.PORT || 8081;
  dbConnect();
  app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
  });
}

module.exports = { app, createApp };
