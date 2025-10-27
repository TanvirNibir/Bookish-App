const { generateBookRecs, generateSearch, generateRandomRecs } = require("../services/bookRecs");
const Book = require('../models/bookModel');

// GENERATE BOOK RECS (returns recommendations without saving to database)
const generateBookRecsText = async (req, res) => {
  try {
    const { title, author, rating, genre } = req.body;
    if (!title || !author || !rating) {
      return res.status(400).json({ message: "All fields are required." });
    }

    // If genre is not provided, we'll let the AI infer it or use a default
    const genreToUse = genre || "General";
    const markdownResponse = await generateBookRecs(title, author, rating, genreToUse);
    const jsonMatch = markdownResponse.match(/```json\s*([\s\S]*?)\s*```/);
    if (!jsonMatch) {
      return res.status(500).json({ error: "Invalid response format. No JSON found." });
    }

    let bookRecs;
    try { 
      bookRecs = JSON.parse(jsonMatch[1]); 
    } catch (parseError) {
      return res.status(500).json({ error: "Error parsing JSON response." });
    }

    const validRecs = bookRecs.filter(
      rec => rec.title && rec.author && rec.description && rec.booktheme && rec.published && rec.genre
    );

    if (validRecs.length === 0) {
      return res.status(400).json({ error: "AI did not return valid book recommendations." });
    }

    // Return recommendations directly without saving to database
    return res.json(validRecs);
  } catch (err) {
    console.error("Error in bookrecs generation:", err);
    res.status(500).json({ message: "Internal server error", error: err.message });
  }
};

// GENERATE SEARCHBAR RECS (returns list only)
const generateSearchText = async (req, res) => {
  try {
    const { genre, pageAmount, yearPublished } = req.body;
    if (!genre || !pageAmount || !yearPublished) {
      return res.status(400).json({ message: "All fields are required." });
    }

    const markdownResponse = await generateSearch(genre, pageAmount, yearPublished);
    const jsonMatch = markdownResponse.match(/```json\s*([\s\S]*?)\s*```/);
    if (!jsonMatch) {
      return res.status(500).json({ error: "Invalid response format. No JSON found." });
    }

    let searchRecs;
    try { searchRecs = JSON.parse(jsonMatch[1]); }
    catch { return res.status(500).json({ error: "Error parsing JSON response." }); }

    return res.status(200).json(Array.isArray(searchRecs) ? searchRecs : []);
  } catch (err) {
    console.error("Error in searchbar recs generation:", err);
    res.status(500).json({ message: "Internal server error", error: err.message });
  }
};

// GENERATE RANDOM RECS (returns random recommendations without any specific criteria)
const generateRandomRecsText = async (req, res) => {
  try {
    const markdownResponse = await generateRandomRecs();
    
    const jsonMatch = markdownResponse.match(/```json\s*([\s\S]*?)\s*```/);
    if (!jsonMatch) {
      return res.status(500).json({ error: "Invalid response format. No JSON found." });
    }

    let randomRecs;
    try { 
      randomRecs = JSON.parse(jsonMatch[1]); 
    } catch (parseError) {
      return res.status(500).json({ error: "Error parsing JSON response." });
    }

    const validRecs = randomRecs.filter(
      rec => rec.title && rec.author && rec.description && rec.booktheme && rec.published && rec.genre
    );

    if (validRecs.length === 0) {
      return res.status(400).json({ error: "AI did not return valid book recommendations." });
    }

    // Return recommendations directly without saving to database
    return res.json(validRecs);
  } catch (err) {
    console.error("Error in random recs generation:", err);
    res.status(500).json({ message: "Internal server error", error: err.message });
  }
};

module.exports = {
  generateBookRecsText,
  generateSearchText,
  generateRandomRecsText,
};
