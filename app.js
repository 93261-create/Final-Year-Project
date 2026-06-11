if(process.env.NODE_ENV !== "production"){
  require("dotenv").config();
} 


const express = require("express");
const app = express();
const mongoose = require("mongoose");
const path = require("path");
const methodOverride = require("method-override");
const ejsMate = require("ejs-mate");
const ExpressError = require("./utils/ExpressError.js");
const session = require("express-session");
const flash = require("connect-flash");
const passport = require("passport");
const LocalStrategy = require("passport-local");
const User = require("./models/user.js"); 
const adminRouter = require("./routes/admin.js");

// Increase request timeout for file uploads (10 minutes)
app.use((req, res, next) => {
  req.setTimeout(600000); // 10 minutes
  res.setTimeout(600000);
  next();
});


const listingRouter = require("./routes/listings.js");
const reviewRouter = require("./routes/review.js"); 
const userRouter = require("./routes/user.js");



const MONGO_URL = "mongodb://127.0.0.1:27017/wanderlust";

main()
  .then(() => console.log("connected to Db"))
  .catch((err) => console.log(err));

async function main() {
  await mongoose.connect(MONGO_URL);
}

// View + static
app.engine("ejs", ejsMate);
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.static(path.join(__dirname, "public")));

const sessionOptions = {
  secret: process.env.SECRET ,
  resave: false,
  saveUninitialized: true,
  cookie: {
    httpOnly: true,
    expires: Date.now() + 1000 * 60 * 60 * 24 * 7, // 1 week
    maxAge: 1000 * 60 * 60 * 24 * 7,
  },
};

// app.get("/", (req, res) => {
//   res.send("Hi, I am root");
// });


app.use(session(sessionOptions));
app.use(flash());

// Passport configuration
app.use(passport.initialize());
app.use(passport.session());
passport.use(new LocalStrategy(User.authenticate()));


passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());



app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use((req, res, next) => {
  res.locals.success = req.flash("success");
  res.locals.error = req.flash("error");
  res.locals.currUser = req.user; 
  next();
});


// app.get("/demouser", async (req, res) => {
//   let fakeuser = new User({ username: "demouser", email: "demouser@example.com" });
//   let registeredUser = await User.register(fakeuser, "demopassword");
//   res.send(registeredUser);
// });

// Method override
app.use(methodOverride("_method"));







app.use("/listings", listingRouter);
app.use("/listings/:id/reviews", reviewRouter); 
app.use("/", userRouter);
app.use("/users", userRouter);
app.use("/admin", adminRouter);



// Error handler
app.use((err, req, res, next) => {
  // If headers already sent, delegate to default Express handler
  if (res.headersSent) return next(err);
  const statuscode = err.statuscode || err.statusCode || 500;
  const message = err.message || "Something went wrong";

  // If API client expects JSON, return JSON error
  if (req.headers.accept?.includes("application/json")) {
    return res.status(statuscode).json({ error: message });
  }

  res.status(statuscode).render("error.ejs", { message, statuscode });
});

app.listen(8080, () => {
  console.log("Server running on 8080");
});