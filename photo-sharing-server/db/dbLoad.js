const mongoose = require("mongoose");
require("dotenv").config();

const models = require("../modelData/models.js");
const User = require("../db/userModel.js");
const Photo = require("../db/photoModel.js");
const SchemaInfo = require("../db/schemaInfo.js");
const { hashPassword } = require("../utils/password.js");

const versionString = "1.0";
const DEFAULT_PASSWORD = "weak";

async function seedDatabase() {
  await User.deleteMany({});
  await Photo.deleteMany({});
  await SchemaInfo.deleteMany({});

  const userModels = models.userListModel();
  const mapFakeId2RealId = {};
  for (const user of userModels) {
    const loginName = user.last_name.toLowerCase();
    const userObj = new User({
      first_name: user.first_name,
      last_name: user.last_name,
      location: user.location,
      description: user.description,
      occupation: user.occupation,
      login_name: loginName,
      password: hashPassword(DEFAULT_PASSWORD),
    });
    try {
      await userObj.save();
      mapFakeId2RealId[user._id] = userObj._id;
      user.objectID = userObj._id;
      console.log(
        "Adding user:",
        `${user.first_name} ${user.last_name} (login_name: ${loginName})`,
        "with ID",
        user.objectID
      );
    } catch (error) {
      console.error("Error creating user:", error);
    }
  }

  const photoModels = [];
  const userIDs = Object.keys(mapFakeId2RealId);
  userIDs.forEach((id) => {
    photoModels.push(...models.photoOfUserModel(id));
  });

  for (const photo of photoModels) {
    const photoObj = await Photo.create({
      file_name: photo.file_name,
      date_time: photo.date_time,
      user_id: mapFakeId2RealId[photo.user_id],
    });
    photo.objectID = photoObj._id;
    if (photo.comments) {
      photo.comments.forEach((comment) => {
        photoObj.comments = photoObj.comments.concat([
          {
            comment: comment.comment,
            date_time: comment.date_time,
            user_id: comment.user.objectID,
          },
        ]);
      });
    }
    try {
      await photoObj.save();
      console.log(
        "Adding photo:",
        photo.file_name,
        "of user ID",
        photoObj.user_id
      );
    } catch (error) {
      console.error("Error creating photo:", error);
    }
  }

  try {
    const schemaInfo = await SchemaInfo.create({
      version: versionString,
    });
    console.log("SchemaInfo object created with version", schemaInfo.version);
  } catch (error) {
    console.error("Error creating schemaInfo:", error);
  }
}

async function dbLoad() {
  const dbUrl = process.env.DB_URL || process.env.MONGODB_URI;
  if (!dbUrl) {
    console.error("Missing DB_URL in environment. Please configure .env first.");
    process.exit(1);
  }

  try {
    await mongoose.connect(dbUrl);
    console.log("Successfully connected to MongoDB!");
    await seedDatabase();
  } catch (error) {
    console.error("Unable to connect to MongoDB:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  dbLoad();
}

module.exports = { seedDatabase };
