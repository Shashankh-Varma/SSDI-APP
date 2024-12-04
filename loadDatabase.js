const mongoose = require("mongoose");
mongoose.Promise = require("bluebird");
mongoose.set("strictQuery", false);
mongoose.connect("mongodb://127.0.0.1/project6", {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

const models = require("./modelData/photoApp.js").models;
const User = require("./schema/user.js");
const Photo = require("./schema/photo.js");
const SchemaInfo = require("./schema/schemaInfo.js");

const versionString = "1.0";

async function loadDatabase() {
  try {
    // Clear existing data
    await Promise.all([
      User.deleteMany({}),
      Photo.deleteMany({}),
      SchemaInfo.deleteMany({})
    ]);

    // Load users and map fake to real IDs
    const userModels = models.userListModel();
    const mapFakeId2RealId = {};

    const userPromises = userModels.map(async (user) => {
      try {
        const userObj = await User.create({
          first_name: user.first_name,
          last_name: user.last_name,
          location: user.location,
          description: user.description,
          occupation: user.occupation,
          login_name: user.last_name.toLowerCase(),
          password: "weak",
        });
        mapFakeId2RealId[user._id] = userObj._id;
        user.objectID = userObj._id;
        console.log(
          "Added user:",
          user.first_name + " " + user.last_name,
          " with ID ",
          user.objectID
        );
      } catch (err) {
        console.error("Error creating user:", err);
      }
    });

    await Promise.all(userPromises);

    // Load photos
    const photoModels = [];
    Object.keys(mapFakeId2RealId).forEach((id) => {
      photoModels.push(...models.photoOfUserModel(id));
    });

    const photoPromises = photoModels.map(async (photo) => {
      try {
        const photoObj = await Photo.create({
          file_name: photo.file_name,
          date_time: photo.date_time,
          user_id: mapFakeId2RealId[photo.user_id],
        });

        photo.objectID = photoObj._id;

        if (photo.comments) {
          photo.comments.forEach((comment) => {
            photoObj.comments.push({
              comment: comment.comment,
              date_time: comment.date_time,
              user_id: comment.user.objectID,
            });
            console.log(
              "Added comment by user %s to photo %s",
              comment.user.objectID,
              photo.file_name
            );
          });
        }
        await photoObj.save();
        console.log(
          "Added photo:",
          photo.file_name,
          " of user ID ",
          photoObj.user_id
        );
      } catch (err) {
        console.error("Error creating photo:", err);
      }
    });

    await Promise.all(photoPromises);

    // Create the SchemaInfo object
    try {
      const schemaInfo = await SchemaInfo.create({
        version: versionString,
      });
      console.log("SchemaInfo created with version", schemaInfo.version);
    } catch (err) {
      console.error("Error creating schemaInfo:", err);
    }

  } catch (err) {
    console.error("Error initializing database:", err);
  } finally {
    // Disconnect from MongoDB
    await mongoose.disconnect();
    console.log("Database load complete and disconnected");
  }
}

loadDatabase();
