// routes/admin.js
const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const Listing = require("../models/listing.js");
const Review = require("../models/review.js");
const User = require("../models/user.js");
const wrapAsync = require("../utils/wrapAsync.js");
const ExpressError = require("../utils/ExpressError.js");
const { isLoggedIn, isAdmin } = require("../middleware.js");

// Apply both middleware to every admin route
router.use(isLoggedIn, isAdmin);

// ─── DASHBOARD ────────────────────────────────────────────────
router.get("/dashboard", wrapAsync(async (req, res) => {
  const totalListings = await Listing.countDocuments();
  const totalReviews  = await Review.countDocuments();
  const totalUsers    = await User.countDocuments();

  res.render("admin/dashboard", {
    totalListings,
    totalReviews,
    totalUsers,
  });
}));

// ─── LISTINGS ─────────────────────────────────────────────────
router.get("/listings", wrapAsync(async (req, res) => {
  const listings = await Listing.find().populate("owner", "username email");
  res.render("admin/listings", { listings });
}));

router.get("/listings/:id/edit", wrapAsync(async (req, res) => {
  const listing = await Listing.findById(req.params.id);
  if (!listing) throw new ExpressError(404, "Listing not found");
  res.render("admin/listings-edit", { listing });
}));

router.put("/listings/:id", wrapAsync(async (req, res) => {
  const { id } = req.params;
  await Listing.findByIdAndUpdate(id, { ...req.body.listing });
  req.flash("success", "Listing updated.");
  res.redirect("/admin/listings");
}));

router.delete("/listings/:id", wrapAsync(async (req, res) => {
  await Listing.findByIdAndDelete(req.params.id); // triggers post hook → deletes reviews
  req.flash("success", "Listing deleted.");
  res.redirect("/admin/listings");
}));

// ─── REVIEWS ──────────────────────────────────────────────────
router.get("/reviews", wrapAsync(async (req, res) => {
  const reviews = await Review.find().populate("author", "username");
  res.render("admin/reviews", { reviews });
}));

router.delete("/reviews/:id", wrapAsync(async (req, res) => {
  const { id } = req.params;
  // Remove review ref from its parent listing
  await Listing.updateOne({ reviews: id }, { $pull: { reviews: id } });
  await Review.findByIdAndDelete(id);
  req.flash("success", "Review deleted.");
  res.redirect("/admin/reviews");
}));

// ─── USERS ────────────────────────────────────────────────────
router.get("/users", wrapAsync(async (req, res) => {
  const users = await User.find().select("-hash -salt");
  res.render("admin/users", { users });
}));

router.delete("/users/:id", wrapAsync(async (req, res) => {
  const { id } = req.params;
  // Delete user's reviews
  await Review.deleteMany({ author: id });
  // Delete user's listings (post hook cleans up listing's reviews)
  const listings = await Listing.find({ owner: id });
  for (let listing of listings) {
    await Listing.findByIdAndDelete(listing._id);
  }
  await User.findByIdAndDelete(id);
  req.flash("success", "User and all their data deleted.");
  res.redirect("/admin/users");
}));

module.exports = router;