// scripts/createAdmin.js
const mongoose = require("mongoose");
const User = require("../models/user.js");

const MONGO_URL = "mongodb://127.0.0.1:27017/wanderlust";

async function main() {
  await mongoose.connect(MONGO_URL);
  console.log("Connected to DB");

  // Delete existing admin if any (clean slate)
  await User.deleteOne({ username: "admin" });
  console.log("Cleared old admin if existed");

  // passport-local-mongoose requires: create instance first, then register
  const newAdmin = new User({
    username: "admin",
    email: "admin@booknest.com",
    role: "admin",
  });

  // .register() hashes the password and saves the user
  const registered = await User.register(newAdmin, "Admin@1234");
  console.log("✅ Admin created successfully!");
  console.log("   Username:", registered.username);
  console.log("   Role:", registered.role);
  console.log("   Login at /login with password: Admin@1234");

  await mongoose.disconnect();
  process.exit(0);
}

main().catch((err) => {
  console.error("❌ Failed:", err.message);
  process.exit(1);
});