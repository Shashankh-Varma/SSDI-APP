"use strict";

const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

// Define the Mongoose Schema for a User
const userSchema = new mongoose.Schema({
  first_name: { type: String, required: true },
  last_name: { type: String, required: true },
  location: { type: String, default: "" }, // Optional field, set default value
  description: { type: String, default: "" }, // Optional field, set default value
  occupation: { type: String, default: "" }, // Optional field, set default value
  login_name: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  bookmarks: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Photo' }]
}, { timestamps: true }); // Add timestamps for createdAt and updatedAt

// Password hashing middleware
userSchema.pre("save", async function(next) {
  if (this.isModified("password")) {
    try {
      const salt = await bcrypt.genSalt(10);
      this.password = await bcrypt.hash(this.password, salt);
    } catch (error) {
      return next(error);
    }
  }
  next();
});

// Method to validate password during login
userSchema.methods.validatePassword = async function(password) {
  return await bcrypt.compare(password, this.password);
};

// Create a Mongoose Model for a User using the userSchema
const User = mongoose.model("User", userSchema);

// Export the User model for use in other files
module.exports = User;
