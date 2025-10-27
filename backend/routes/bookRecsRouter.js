const express = require("express");
const router = express.Router();
const { generateBookRecsText, generateRandomRecsText } = require("../controllers/bookRecsControllers");

// POST /api/bookrecs/generate - Generate personalized book recommendations based on reviewed book
router.post("/generate", generateBookRecsText);

// POST /api/bookrecs/random - Generate random book recommendations
router.post("/random", generateRandomRecsText);

module.exports = router;
