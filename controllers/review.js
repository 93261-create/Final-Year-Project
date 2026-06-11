const mongoose = require("mongoose");
const ExpressError = require("../utils/ExpressError");
const Review = require("../models/review.js");
const Listing = require("../models/listing.js");


module.exports.createReview = async (req, res) => {
  let listing =await Listing.findById(req.params.id);
  let newReview = new Review(req.body.review);
    newReview.author = req.user._id;
  listing.reviews.push(newReview);
  await newReview.save();
  await listing.save();
  req.flash("success", "Review added successfully!");
   res.redirect(`/listings/${listing._id}`);
};


module.exports.destroyReview = async (req, res) => {
  const listingId = req.params.id;
  const { reviewId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(listingId) || !mongoose.Types.ObjectId.isValid(reviewId)) {
    throw new ExpressError(404, "Listing or review not found");
  }
  await Listing.findByIdAndUpdate(listingId, { $pull: { reviews: reviewId } });
  await Review.findByIdAndDelete(reviewId);
  req.flash("success", "Review deleted successfully!");
  res.redirect(`/listings/${listingId}`);
};