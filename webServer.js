const mongoose = require("mongoose");
const async = require("async");
const express = require("express");
const session = require("express-session");
const bodyParser = require("body-parser");
const path = require("path");
const multer = require("multer");
const fs = require("fs");

const User = require("./schema/user.js");
const Photo = require("./schema/photo.js");

mongoose.set("strictQuery", false);
mongoose.connect("mongodb://127.0.0.1/project6", {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

const app = express();
const upload = multer({ dest: "uploads/" });

app.use(bodyParser.json());
app.use(
  session({
    secret: "secretKey",
    resave: false,
    saveUninitialized: true,
    cookie: {
      maxAge: 24 * 60 * 60 * 1000, // 1 day
      httpOnly: true,
      secure: false,
      sameSite: "lax",
    },
  })
);

app.use(express.static(path.join(__dirname, "./")));
app.use("/images", express.static(path.join(__dirname, "uploads")));

// CORS handling
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "http://localhost:3000");
  res.header("Access-Control-Allow-Credentials", "true");
  next();
});

// Middleware to protect routes
const requireLogin = (req, res, next) => {
  if (!req.session.user_id) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  next();
};

// Auth check endpoint
app.get("/auth/check", (req, res) => {
  if (req.session.user_id) {
    User.findById(req.session.user_id, "first_name last_name")
      .then(user => {
        if (user) {
          res.status(200).json({ user });
        } else {
          res.status(401).json({ error: "User not found" });
        }
      })
      .catch(err => {
        res.status(500).json({ error: "Internal server error" });
      });
  } else {
    res.status(401).json({ error: "Not authenticated" });
  }
});

// Login route
app.post("/admin/login", async (req, res) => {
  const { login_name, password } = req.body;
  try {
    const user = await User.findOne({ login_name });
    if (!user || !(await user.validatePassword(password))) {
      return res.status(400).json({ error: "Invalid credentials" });
    }
    req.session.user_id = user._id;
    req.session.first_name = user.first_name;
    res.status(200).json({ user });
  } catch (err) {
    res.status(500).json({ error: "Internal server error" });
  }
});

// Route to upload a new photo (requires login)
app.post("/photos/new", requireLogin, upload.single("uploadedphoto"), async (req, res) => {
  req.setTimeout(5000); // Sets a 5-second timeout

  if (!req.file) {
    return res.status(400).json({ error: "No file uploaded" });
  }

  try {
    const newPhoto = new Photo({
      user_id: req.session.user_id,
      file_name: req.file.filename,
      date_time: new Date(),
      comments: [],
    });
    await newPhoto.save();
    res.status(200).json({ message: "Photo uploaded successfully" });
  } catch (error) {
    res.status(500).json({ error: "Error uploading photo" });
  }
});


// Registration route
app.post("/user", async (req, res) => {
  const { first_name, last_name, location, description, occupation, login_name, password } = req.body;
  if (!first_name || !last_name || !login_name || !password) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  try {
    const existingUser = await User.findOne({ login_name });
    if (existingUser) {
      return res.status(400).json({ error: "Username already exists" });
    }

    const newUser = new User({ first_name, last_name, location, description, occupation, login_name, password });
    await newUser.save();
    res.status(200).json(newUser);
  } catch (error) {
    res.status(500).json({ error: "Error creating user" });
  }
});

// Logout route (requires login)
app.post("/admin/logout", requireLogin, (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ error: "Failed to logout" });
    }
    res.status(200).json({ message: "Logged out successfully" });
  });
});

// Route to add a comment to a photo (requires login)
// Route to add a comment to a photo (requires login)
app.post("/commentsOfPhoto/:photo_id", requireLogin, async (req, res) => {
  const { photo_id } = req.params;
  const { comment } = req.body;
  if (!comment || !comment.trim()) {
    return res.status(400).json({ error: "Comment cannot be empty" });
  }
  try {
    const photo = await Photo.findById(photo_id);
    if (!photo) {
      return res.status(404).json({ error: "Photo not found" });
    }
    const newComment = {
      comment,
      date_time: new Date(),
      user_id: req.session.user_id,
    };
    photo.comments.push(newComment);
    await photo.save();
    const updatedPhoto = await Photo.findById(photo_id).populate({
      path: "comments.user_id",
      select: "first_name last_name",
    });
    res.status(200).json(updatedPhoto.comments);
  } catch (error) {
    res.status(500).json({ error: "Could not add comment" });
  }
});

// Route to get photos of a user (requires login)
app.get("/photosOfUser/:id", requireLogin, async (req, res) => {
  const id = req.params.id;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: "Invalid user ID" });
  }

  try {
    
    const photos = await Photo.find({ user_id: id }, "-__v -createdAt -updatedAt");
    if (photos.length === 0) {
     
      return res.status(404).json({ error: "No photos found for this user" });
    }

    const photosWithComments = await Promise.all(
      photos.map(async (photo) => {
        const photoObj = photo.toObject();
        const commentsWithUsers = await Promise.all(
          photoObj.comments.map(async (comment) => {
            const user = await User.findById(comment.user_id, "_id first_name last_name");
            return {
              comment: comment.comment,
              date_time: comment.date_time,
              _id: comment._id,
              user: user || null,
            };
          })
        );
        photoObj.comments = commentsWithUsers;
        return photoObj;
      })
    );

    
    res.status(200).json(photosWithComments);
  } catch (err) {
    
    res.status(500).json({ error: "Could not retrieve photos" });
  }
});


// Route to get user list (requires login)
app.get("/user/list", requireLogin, async (req, res) => {
  try {
    const users = await User.find({}, "_id first_name last_name");
    res.status(200).json(users);
  } catch (err) {
    res.status(500).json({ error: "Could not retrieve user list" });
  }
});

// Route to get a specific user’s details (requires login)
app.get("/user/:id", requireLogin, async (req, res) => {
  const id = req.params.id;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: "Invalid user ID" });
  }

  try {
    const user = await User.findById(id, "first_name last_name location description occupation");
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }
    res.status(200).json(user);
  } catch (err) {
    res.status(500).json({ error: "Could not retrieve user details" });
  }
});

// Route to get photos of a user (requires login)
app.get("/photosOfUser/:id", requireLogin, async (req, res) => {
  const id = req.params.id;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: "Invalid user ID" });
  }

  try {
    const photos = await Photo.find({ user_id: id }, "-__v -createdAt -updatedAt");
    if (photos.length === 0) {
      return res.status(404).json({ error: "No photos found for this user" });
    }

    const photosWithComments = await Promise.all(
      photos.map(async (photo) => {
        const photoObj = photo.toObject();
        const commentsWithUsers = await Promise.all(
          photoObj.comments.map(async (comment) => {
            const user = await User.findById(comment.user_id, "_id first_name last_name");
            return {
              comment: comment.comment,
              date_time: comment.date_time,
              _id: comment._id,
              user: user || null,
            };
          })
        );
        photoObj.comments = commentsWithUsers;
        return photoObj;
      })
    );

    res.status(200).json(photosWithComments);
  } catch (err) {
    res.status(500).json({ error: "Could not retrieve photos" });
  }
});
// Server-side: /auth/check endpoint
app.get("/auth/check", (req, res) => {
  if (req.session.user_id) {
    User.findById(req.session.user_id, "first_name last_name")
      .then(user => {
        if (user) {
          res.status(200).json({ user });
        } else {
          res.status(401).json({ error: "User not found" });
        }
      })
      .catch(err => {
        res.status(500).json({ error: "Internal server error" });
      });
  } else {
    res.status(401).json({ error: "Not authenticated" });
  }
});


// Version info route
app.get("/test/info", (req, res) => {
  res.json({ version: "2.0" });
});

// Start the server
const server = app.listen(3000, () => {
  console.log("Listening at http://localhost:3000");
});
