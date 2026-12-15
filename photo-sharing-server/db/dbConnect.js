const mongoose = require("mongoose");
require("dotenv").config();

async function dbConnect(uri) {
  const dbUrl = uri || process.env.DB_URL || process.env.MONGODB_URI;
  if (!dbUrl) {
    console.error(
      "Missing DB_URL environment variable. Copy .env.example to .env and configure your MongoDB connection string."
    );
    return null;
  }

  try {
    await mongoose.connect(dbUrl);
    console.log("Successfully connected to MongoDB!");
    return mongoose.connection;
  } catch (error) {
    console.error("Unable to connect to MongoDB!");
    console.error(error);
    return null;
  }
}

module.exports = dbConnect;
