const express = require('express');
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync.js");
const ExpressError = require("../utils/ExpressError.js");
const Listing = require("../models/listing.js");
const mongoose = require("mongoose");
const { isLoggedIn, isOwner, validateListing } = require("../middleware.js");
const listingController = require("../controllers/listing.js");
const multer = require("multer");
const {storage} = require("../cloudConfig.js");

// Configure multer with timeout and file size limits
const upload = multer({ 
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  }
});

// Multer error handler middleware
const handleMulterError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'FILE_TOO_LARGE') {
      req.flash("error", "File size exceeds 5MB limit");
    } else {
      req.flash("error", "File upload error: " + err.message);
    }
    return res.redirect("/listings/new");
  } else if (err) {
    req.flash("error", "Upload error: " + err.message);
    return res.redirect("/listings/new");
  }
  next();
};



router.route("/")
// index rote
.get(wrapAsync( listingController.index))
// create route
.post(
  isLoggedIn,
  upload.single("listing[image]"),
  handleMulterError,
  validateListing,
  wrapAsync(listingController.createListing)
)



// New
router.get("/new", isLoggedIn, (listingController.renderNewForm)); 


router.route("/:id")
// Show
.get(
  wrapAsync(listingController.showListing)
)
// Update
.put(
  isLoggedIn,
  wrapAsync(isOwner),
  upload.single("listing[image]"),
  wrapAsync(listingController.updateListing)
)
// Delete
.delete(
  isLoggedIn,
  wrapAsync(isOwner),
  wrapAsync(listingController.destroyListing)
);

 

// Edit
router.get(
  "/:id/edit",
  isLoggedIn,
  wrapAsync(isOwner),
  wrapAsync(listingController.renderEditForm)
);






module.exports = router; 