const express = require('express');
const router = express.Router({ mergeParams: true });
const wrapAsync = require("../utils/wrapAsync.js");
const ExpressError = require("../utils/ExpressError.js");
const mongoose = require("mongoose");
const Review = require("../models/review.js");
const Listing = require("../models/listing.js");
const {validateReview, isLoggedIn, isreviewAuthor} = require("../middleware.js")

const reviewController = require("../controllers/review.js");



 




//reviews
router.post("/", isLoggedIn, validateReview, wrapAsync(reviewController.createReview));  


//Delete review
router.delete("/:reviewId", isLoggedIn, wrapAsync(isreviewAuthor), wrapAsync(reviewController.destroyReview));


module.exports = router;
