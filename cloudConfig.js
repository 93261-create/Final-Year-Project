const cloudinary = require('cloudinary');
const CloudinaryStorage = require('multer-storage-cloudinary');


cloudinary.v2.config({
  cloud_name: process.env.CLOUD_NAME,
  api_key: process.env.CLOUD_API_KEY,
  api_secret: process.env.CLOUD_API_SECRET
});


const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'wanderlust_DEV', // Optional: specify a folder in Cloudinary to store images
    allowedformats: ['png', 'jpg', 'jpeg'], // supports promises as well
    
  },
});


module.exports = { storage, cloudinary };