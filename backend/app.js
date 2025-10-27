const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const express = require("express");
const connectDB = require("./config/db");

const bookRouter = require("./routes/bookRouter");
const userRouter = require("./routes/userRouter");
const bookshelfRouter = require("./routes/bookshelfRouter");
const noteRouter = require("./routes/noteRouter");
const imageRouter = require("./routes/imageRouter");
const searchRouter = require("./routes/searchRouter");
const bookRecsRouter = require("./routes/bookRecsRouter");
const contactRouter = require("./routes/contactRouter");
const auth = require("./middleware/auth");
const app = express();
const cors = require('cors')

app.use(cors())
app.use(express.static('view'));


const {
  generateBookRecsText,
  generateSearchText,
} = require("./controllers/bookRecsControllers");


connectDB();

// Set proper limits for JSON and URL-encoded payloads
app.use(express.json({ limit: "2000mb" }));
app.use(express.urlencoded({ extended: true, limit: "2000mb" }));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
// health
app.get("/", (_req, res) => res.send("API Running!"));

// legacy endpoints (optional)
app.post("/api/generateBookRecs", generateBookRecsText);
app.post("/api/generateSearchRecs", generateSearchText);

// primary search endpoint used by the frontend
app.use("/api/search", searchRouter);

// book recommendations endpoint for personalized recommendations
app.use("/api/book-recommendations", bookRecsRouter);

// (optional safety; you can keep or remove this duplicate direct mount)
app.post("/api/search/generate", generateSearchText);

// public routes
app.use("/api/users", userRouter);
app.use("/api/contact", contactRouter);

// protected routes - require authentication
app.use(auth);
app.use("/api/books", bookRouter);

// bookshelf routes (both for compatibility)
app.use("/api/bookshelf", bookshelfRouter);
app.use("/api/bookshelfs", bookshelfRouter);

// notes & images
app.use("/api/bookshelfs/notes", noteRouter);
app.use("/api/bookshelfs/images", imageRouter);

app.use((req, res) => {
  res.sendFile(__dirname + '/view/index.html');
});

module.exports = app;