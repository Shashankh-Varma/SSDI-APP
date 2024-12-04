const mongoose = require("mongoose");
const express = require("express");
const session = require("express-session");
const bodyParser = require("body-parser");
const path = require("path");
const multer = require("multer");

const User = require("./schema/user.js");
const Photo = require("./schema/photo.js");

const ActivitySchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  activity_type: String,
  target_photo_id: { type: mongoose.Schema.Types.ObjectId, ref: "Photo", required: false },
  date_time: { type: Date, default: Date.now },
});
const Activity = mongoose.model("Activity", ActivitySchema);

mongoose.set("strictQuery", false);
mongoose.connect("mongodb://127.0.0.1/project6", {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

const app = express();
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const name = path.basename(file.originalname, ext).replace(/\s+/g, "_");
    cb(null, `${name}-${Date.now()}${ext}`);
  },
});
const upload = multer({ storage });

app.use(bodyParser.json());
app.use(
  session({
    secret: "secretKey",
    resave: false,
    saveUninitialized: true,
    cookie: {
      maxAge: 24 * 60 * 60 * 1000,
      httpOnly: true,
      secure: false,
      sameSite: "lax",
    },
  })
);

app.use(express.static(path.join(__dirname, "./")));
app.use(
  "/images",
  express.static(path.join(__dirname, "uploads"), {
    setHeaders: (res, filePath) => {
      const ext = path.extname(filePath).toLowerCase();
      const mimeTypes = {
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".png": "image/png",
        ".gif": "image/gif",
      };
      const contentType = mimeTypes[ext] || "application/octet-stream";
      res.setHeader("Content-Type", contentType);
    },
  })
);

app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "http://localhost:3000");
  res.header("Access-Control-Allow-Credentials", "true");
  next();
});

const requireLogin = (req, res, next) => {
  if (!req.session.user_id) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  return next(); // Explicitly return next() to satisfy ESLint's consistent-return rule.
};


const logActivity = async (userId, activityType, targetPhotoId = null) => {
  const activity = new Activity({
    user_id: userId,
    activity_type: activityType,
    target_photo_id: targetPhotoId,
  });
  await activity.save();
};

app.get("/user/activities", requireLogin, async (req, res) => {
  try {
    const activities = await Activity.aggregate([
      { $sort: { date_time: -1 } },
      {
        $group: {
          _id: "$user_id",
          lastActivity: { $first: "$$ROOT" },
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "user",
        },
      },
      { $unwind: "$user" },
      {
        $lookup: {
          from: "photos",
          localField: "lastActivity.target_photo_id",
          foreignField: "_id",
          as: "photo",
        },
      },
      { $unwind: { path: "$photo", preserveNullAndEmptyArrays: true } },
    ]);

    if (activities && activities.length > 0) {
      return res.status(200).json(
        activities.map((activity) => ({
          user_id: activity.user._id,
          first_name: activity.user.first_name,
          last_name: activity.user.last_name,
          activity_type: activity.lastActivity.activity_type,
          date_time: activity.lastActivity.date_time,
          file_name: activity.photo?.file_name || null,
        }))
      );
    } else {
      return res.status(404).json({ error: "No activities found" }); // Return a 404 response when no activities are found
    }
  } catch (error) {
    console.error("Error fetching user activities:", error);
    return res.status(500).json({ error: "Error fetching user activities" });
  }
});


app.get("/auth/check", (req, res) => {
  if (req.session.user_id) {
    return User.findById(req.session.user_id, "first_name last_name")
      .then((user) => {
        if (user) {
          return res.status(200).json({ user });
        }
        return res.status(401).json({ error: "User not found" });
      })
      .catch(() => res.status(500).json({ error: "Internal server error" }));
  }
  return res.status(401).json({ error: "Not authenticated" });
});

app.post("/admin/login", async (req, res) => {
  const { login_name, password } = req.body;
  try {
    const user = await User.findOne({ login_name });
    if (!user || !(await user.validatePassword(password))) {
      return res.status(400).json({ error: "Invalid credentials" });
    }
    req.session.user_id = user._id;
    req.session.first_name = user.first_name;

    await logActivity(user._id, "login");
    return res.status(200).json({ user });
  } catch (err) {
    return res.status(500).json({ error: "Internal server error" });
  }
});

app.post("/photos/new", requireLogin, upload.single("uploadedphoto"), async (req, res) => {
  console.log("Uploaded file:", req.file);

  if (!req.file) {
    return res.status(400).json({ error: "No file uploaded" }); // Return early if no file is uploaded
  }

  try {
    const newPhoto = new Photo({
      user_id: req.session.user_id,
      file_name: req.file.filename,
      date_time: new Date(),
      comments: [],
    });

    await newPhoto.save();
    console.log("Photo saved successfully:", newPhoto);

    await logActivity(req.session.user_id, "photo upload", newPhoto._id);
    console.log("Activity logged successfully");

    return res.status(200).json({ message: "Photo uploaded successfully" }); // Return success response
  } catch (error) {
    console.error("Error uploading photo:", error);
    return res.status(500).json({ error: "Error uploading photo" }); // Return error response in case of failure
  }
});



// Registration route
app.post("/user", async (req, res) => {
  const { first_name, last_name, location, description, occupation, login_name, password } = req.body;

  if (!first_name || !last_name || !login_name || !password) {
    return res.status(400).json({ error: "Missing required fields" }); // Ensure early return
  }

  try {
    const existingUser = await User.findOne({ login_name });
    if (existingUser) {
      return res.status(400).json({ error: "Username already exists" }); // Ensure return when username exists
    }

    const newUser = new User({ first_name, last_name, location, description, occupation, login_name, password });
    await newUser.save();

    // Automatically create session for new user
    req.session.user_id = newUser._id;
    req.session.first_name = newUser.first_name;

    return req.session.save((err) => {
      if (err) {
        return res.status(500).json({ error: "Session save failed after registration" }); // Ensure return on error
      }
      return res.status(200).json(newUser); // Ensure return on success
    });
  } catch (error) {
    return res.status(500).json({ error: "Error creating user" }); // Ensure return in catch block
  }
});


// Logout route (requires login)
app.post("/admin/logout", requireLogin, async (req, res) => {
  const userId = req.session.user_id;
  req.session.destroy(async (err) => {
    if (err) {
      return res.status(500).json({ error: "Failed to logout" }); // Ensure return on error
    }

    try {
      // Log logout activity
      await logActivity(userId, "logout");
      return res.status(200).json({ message: "Logged out successfully" }); // Ensure return on success
    } catch (error) {
      console.error("Error logging logout activity:", error);
      return res.status(500).json({ error: "Error during logout process" }); // Ensure return in catch block
    }
  });
});

// Route to add a comment to a photo (requires login)
app.post("/commentsOfPhoto/:photo_id", requireLogin, async (req, res) => {
  const { photo_id } = req.params;
  const { comment } = req.body;

  if (!comment || !comment.trim()) {
    return res.status(400).json({ error: "Comment cannot be empty" }); // Ensure return on validation failure
  }

  try {
    const photo = await Photo.findById(photo_id);
    if (!photo) {
      return res.status(404).json({ error: "Photo not found" }); // Ensure return if photo not found
    }

    // Add the new comment
    const newComment = {
      comment,
      date_time: new Date(),
      user_id: req.session.user_id,
    };
    photo.comments.push(newComment);
    await photo.save();

    // Log the comment activity
    await logActivity(req.session.user_id, "comment", photo_id);

    // Fetch updated comments with populated user details
    const updatedPhoto = await Photo.findById(photo_id).populate({
      path: "comments.user_id",
      select: "first_name last_name",
    });

    // Debug: Log the populated photo
    console.log("Updated Photo with Populated Comments:", updatedPhoto.comments);

    // Send only the comments array with populated user details
    return res.status(200).json(updatedPhoto.comments); // Ensure return on success
  } catch (error) {
    console.error("Error adding comment:", error);
    return res.status(500).json({ error: "Could not add comment" }); // Ensure return in catch block
  }
});


// Route to get a specific photo by photo_id (requires login)
// Route to get a specific photo by photo_id (requires login)
app.get("/photo/:photo_id", requireLogin, async (req, res) => {
  const { photo_id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(photo_id)) {
    return res.status(400).json({ error: "Invalid photo ID" });
  }

  try {
    const photo = await Photo.findById(photo_id).populate({
      path: "comments.user_id",
      select: "first_name last_name",
    });

    if (!photo) {
      return res.status(404).json({ error: "Photo not found" }); // Ensure return on photo not found
    }

    return res.status(200).json(photo); // Ensure return on success
  } catch (err) {
    console.error("Error retrieving photo:", err);
    return res.status(500).json({ error: "Could not retrieve photo" }); // Ensure return in catch block
  }
});

// Route to get photos of a user (requires login)
app.get("/photosOfUser/:id", requireLogin, async (req, res) => {
  const id = req.params.id;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: "Invalid user ID" }); // Ensure return on invalid ID
  }

  try {
    const photos = await Photo.find({ user_id: id }, "-__v -createdAt -updatedAt");
    if (photos.length === 0) {
      return res.status(404).json({ error: "No photos found for this user" }); // Ensure return if no photos
    }

    const photosWithComments = await Promise.all(
      photos.map(async (photo) => {
        const photoObj = photo.toObject();

        // Populate user details for each comment
        photoObj.comments = await Promise.all(
          photoObj.comments.map(async (comment) => {
            const user = await User.findById(comment.user_id, "_id first_name last_name");
            return {
              ...comment,
              user_id: user || null, // Assign user details directly to user_id
            };
          })
        );

        return photoObj;
      })
    );

    return res.status(200).json(photosWithComments); // Ensure return on success
  } catch (err) {
    console.error("Error retrieving photos:", err);
    return res.status(500).json({ error: "Could not retrieve photos" }); // Ensure return in catch block
  }
});


// Route to toggle a bookmark
// Route to toggle a bookmark
app.post('/bookmark/:photoId', requireLogin, async (req, res) => {
  const { photoId } = req.params;
  const userId = req.session.user_id;

  try {
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const isBookmarked = user.bookmarks.includes(photoId);
    if (isBookmarked) {
      // Remove bookmark
      user.bookmarks = user.bookmarks.filter((id) => id.toString() !== photoId);
    } else {
      // Add bookmark
      user.bookmarks.push(photoId);
    }

    await user.save();
    return res.status(200).json({ bookmarks: user.bookmarks }); // Ensure return here
  } catch (error) {
    console.error('Error toggling bookmark:', error);
    return res.status(500).json({ error: 'Could not toggle bookmark' }); // Ensure return in catch block
  }
});

// Route to get user bookmarks
app.get('/user/bookmarks', requireLogin, async (req, res) => {
  try {
    const user = await User.findById(req.session.user_id).populate('bookmarks', 'file_name date_time');
    return res.status(200).json(user.bookmarks); // Ensure return here
  } catch (error) {
    console.error('Error retrieving bookmarks:', error);
    return res.status(500).json({ error: 'Could not retrieve bookmarks' }); // Ensure return in catch block
  }
});

// Route to get user list (requires login)
app.get("/user/list", requireLogin, async (req, res) => {
  try {
    const users = await User.find({}, "_id first_name last_name");
    return res.status(200).json(users); // Ensure return here
  } catch (err) {
    console.error("Error retrieving user list:", err);
    return res.status(500).json({ error: "Could not retrieve user list" }); // Ensure return in catch block
  }
});

// Route to get a specific user’s details (requires login)
app.get("/user/:id", requireLogin, async (req, res) => {
  const id = req.params.id;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: "Invalid user ID" }); // Ensure return on invalid ID
  }

  try {
    const user = await User.findById(id, "first_name last_name location description occupation");
    if (!user) {
      return res.status(404).json({ error: "User not found" }); // Ensure return if user not found
    }
    return res.status(200).json(user); // Ensure return here
  } catch (err) {
    console.error("Error retrieving user details:", err);
    return res.status(500).json({ error: "Could not retrieve user details" }); // Ensure return in catch block
  }
});

// Route to get photos of a user (requires login)
app.get("/photosOfUser/:id", requireLogin, async (req, res) => {
  const id = req.params.id;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: "Invalid user ID" }); // Ensure return on invalid ID
  }

  try {
    const photos = await Photo.find({ user_id: id }, "-__v -createdAt -updatedAt");
    if (photos.length === 0) {
      return res.status(404).json({ error: "No photos found for this user" }); // Ensure return if no photos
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

    return res.status(200).json(photosWithComments); // Ensure return on success
  } catch (err) {
    console.error("Error retrieving photos:", err);
    return res.status(500).json({ error: "Could not retrieve photos" }); // Ensure return in catch block
  }
});

// Server-side: /auth/check endpoint
app.get("/auth/check", (req, res) => {
  if (req.session.user_id) {
    return User.findById(req.session.user_id, "first_name last_name")
      .then(user => {
        if (user) {
          return res.status(200).json({ user });
        } else {
          return res.status(401).json({ error: "User not found" });
        }
      })
      .catch(() => {
        return res.status(500).json({ error: "Internal server error" });
      });
  } else {
    return res.status(401).json({ error: "Not authenticated" });
  }
});

// Version info route
app.get("/test/info", (req, res) => {
  return res.json({ version: "2.0" }); // Added explicit return
});

// Endpoint to get the most recent photo of a user
app.get("/user/:id/latestPhoto", requireLogin, async (req, res) => {
  const userId = req.params.id;
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    return res.status(400).json({ error: "Invalid user ID" });
  }

  try {
    const latestPhoto = await Photo.findOne({ user_id: userId }).sort({ date_time: -1 }).exec();
    if (!latestPhoto) {
      return res.status(404).json({ error: "No photos found for this user" });
    }

    return res.status(200).json({
      file_name: latestPhoto.file_name,
      date_time: latestPhoto.date_time,
    });
  } catch (err) {
    console.error("Error fetching latest photo:", err);
    return res.status(500).json({ error: "Could not retrieve latest photo" });
  }
});

// Endpoint to get the most commented photo of a user
app.get("/user/:userId/mostCommentedPhoto", async (req, res) => {
  const { userId } = req.params;

  try {
    const mostCommentedPhoto = await Photo.aggregate([
      { $match: { user_id: mongoose.Types.ObjectId(userId) } },
      { $addFields: { commentsCount: { $size: "$comments" } } },
      { $sort: { commentsCount: -1 } },
      { $limit: 1 },
      { $project: { file_name: 1, date_time: 1, commentsCount: 1 } },
    ]);

    if (mostCommentedPhoto.length === 0) {
      return res.status(404).json({ error: "No photos found" });
    }

    return res.status(200).json({
      photo: mostCommentedPhoto[0],
      commentsCount: mostCommentedPhoto[0].commentsCount,
    });
  } catch (error) {
    console.error("Error fetching most commented photo:", error);
    return res.status(500).json({ error: "Error fetching most commented photo" });
  }
});

// Start the server
app.listen(3000, () => {
  console.log("Listening at http://localhost:3000");
});

