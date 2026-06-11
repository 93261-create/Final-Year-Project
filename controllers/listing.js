const Listing = require("../models/listing");
const mongoose = require("mongoose");
const ExpressError = require("../utils/ExpressError");
const { listingSchema } = require("../schema.js");
const mbxGeocoding = require('@mapbox/mapbox-sdk/services/geocoding');
const mapToken = process.env.MAP_TOKEN;
const geocodingClient = mbxGeocoding({ accessToken: mapToken });




module.exports.index = async (req, res) => {
    const allListings = await Listing.find({});
    res.render("listings/index.ejs", { allListings });
  };



  module.exports.renderNewForm = (req, res) => {
  res.render("listings/new.ejs");
};


module.exports.showListing = async (req, res) => {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new ExpressError(404, "Listing not found");
    }
    const listing = await Listing.findById(id).populate({ "path": "reviews", populate: { path: "author" } })
      .populate("owner");
    if (!listing) {
      req.flash("error", "Listing not found");
      return res.redirect("/listings");
    }
    res.render("listings/show.ejs", { listing });
  };


  module.exports.createListing = async (req, res) => {
    let response = await geocodingClient.forwardGeocode({
  query: 'Lahore, Pakistan',
  limit: 1,
})
  .send();



    if (!req.body || !req.body.listing) {
      throw new ExpressError(400, "Invalid listing data submitted.");
    }
    const listingData = req.body.listing;

    // Get Cloudinary uploaded image info if present
    const url = req.file?.secure_url || req.file?.path;
    const filename = req.file?.public_id || req.file?.filename;
    
    // Use the Cloudinary URL if file was uploaded
    if (url) {
      listingData.image = { url, filename };
    } else if (listingData.image && typeof listingData.image === "string") {
      // Fallback to URL from form if provided
      listingData.image = { url: listingData.image };
    }

    const newListing = new Listing(listingData);
    newListing.owner = req.user._id; // Associate listing with logged-in user 
    newListing.geometry = response.body.features[0].geometry; // Add geocoding data to listing  
    let savedListing = await newListing.save();
    console.log("Saved listing:", savedListing);

    req.flash("success", "Listing created successfully!");
    res.redirect("/listings");
  };


    module.exports.renderEditForm = async (req, res) => {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
          throw new ExpressError(404, "Listing not found");
        }
        const listing = await Listing.findById(id).populate({ path: "reviews", populate: { path: "author" } });
        if (!listing) {
          req.flash("error", "Listing not found");
          return res.redirect("/listings");
        }
        if (!req.isAuthenticated()) {
          req.flash("error", "You must be logged in to edit a listing.");
          return res.redirect("/login");
        }
        req.flash("success", "Listing loaded for editing!");
        let originalImageUrl = listing.image.url;
        originalImageUrl = originalImageUrl.replace("/upload", "/upload/w_250"); // Add transformation for thumbnail preview    
        res.render("listings/edit.ejs", { listing , originalImageUrl});
      };


      module.exports.updateListing = async (req, res) => {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new ExpressError(404, "Listing not found");
    }

    const listingData = req.body?.listing ?? req.body;
    if (!listingData || Object.keys(listingData).length === 0) {
      throw new ExpressError(400, "Form data is missing");
    }

    // Handle image: if file uploaded, use it; if form field empty, preserve existing image
    if (req.file) {
      listingData.image = { 
        url: req.file.secure_url || req.file.path,
        filename: req.file.public_id || req.file.filename
      };
    } else if (listingData.image === "") {
      // If no file uploaded and image field is empty, don't update image field
      delete listingData.image;
    } else if (typeof listingData.image === "string" && listingData.image) {
      // If image is a non-empty URL string, convert to object
      listingData.image = { url: listingData.image };
    }

    const listing = await Listing.findByIdAndUpdate(id, listingData, {
      returnDocument: 'after',
      runValidators: true,
    });

    if (!listing) throw new ExpressError(404, "Listing not found");

    req.flash("success", "Listing updated successfully!");
    res.redirect(`/listings/${id}`);
  };


  module.exports.destroyListing = async (req, res) => {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new ExpressError(404, "Listing not found");
    }

    const deletedListing = await Listing.findByIdAndDelete(id);
    if (!deletedListing) throw new ExpressError(404, "Listing not found");

    // JSON for API clients
    if (req.headers.accept?.includes("application/json")) {
      return res.status(200).json({ deleted: true, listing: deletedListing });
    }
    req.flash("success", "Listing deleted successfully!");
    res.redirect("/listings");
  };