const model = require("./gemini");


// Shared, strict schema and validation directives used by all generators
const SHARED_JSON_ARRAY_SCHEMA = `[
  {
    "title": "title of the book",
    "author": "author's name",
    "genre": "the genre of the book in English",
    "description": "a short description of the book",
    "booktheme": "hex code of a color that represents the theme of the book",
    "published": "the year the book was published"
  }
]`;

const SHARED_HARD_CONSTRAINTS = `
STRICT OUTPUT RULES (MANDATORY):
- Output MUST be a valid JSON array with exactly 50 objects.
- Do NOT include any prose, explanations, markdown, comments, or code fences.
- Use straight double quotes only; no smart quotes.
- No trailing commas; keys must match schema exactly.
- All text must be in English.
- Fields constraints:
  - title: non-empty string, unique across all 50 items.
  - author: non-empty string.
  - genre: one clear genre in English (e.g., "Fantasy").
  - description: 1–2 sentences, 20–45 words.
  - booktheme: valid hex color in the form #RRGGBB.
  - published: four-digit year between 1400 and 2026 inclusive.
VALIDATION (BEFORE YOU RESPOND):
- Validate each object against the schema and constraints above.
- Remove duplicates by title (case-insensitive).
- If any item violates constraints and cannot be fixed, replace it with a different valid book.
- If you cannot produce 50 valid items, return an empty JSON array [] instead of partial or invalid output.
`;

const buildPrompt = (systemPurpose, taskSpecificRules, userInputLines) => `
You are a certified librarian and bibliographic data specialist. ${systemPurpose}

Return a strictly validated JSON array that adheres to the following schema:
${SHARED_JSON_ARRAY_SCHEMA}

Additional task-specific rules:
${taskSpecificRules}

User input:
${userInputLines}

${SHARED_HARD_CONSTRAINTS}
`;

const generateBookRecs = async (title, author, rating, genre) => {
  const taskRules = `
- Personalize recommendations based on the provided title, author, user rating, and genre.
- If rating < 2, recommend books from AT LEAST four different genres that are all different from the provided genre; include NONE from the same genre.
- If rating >= 4, prioritize books in the same or closely related genres.
- Ensure a healthy mix of classic and contemporary works.
`;

  const userLines = `Title: ${title}\nAuthor: ${author}\nRating (1-5): ${rating}\nGenre: ${genre}`;

  const prompt = buildPrompt(
    "Generate personalized book recommendations.",
    taskRules,
    userLines
  );

  try {
    const result = await model(prompt);
    if (result.text) {
      return result.text();
    } else if (typeof result === 'string') {
      return result;
    } else if (result.response && result.response.text) {
      return result.response.text();
    } else {
      throw new Error('Unexpected response format from Gemini API');
    }
  } catch (error) {
    console.error('Gemini API error:', error);
    throw new Error(error.message);
  }
};


const generateSearch = async (genre, pageAmount, yearPublished) => {
  const taskRules = `
- Tailor recommendations to the specified genre, approximate page count, and publication year.
- Prefer books within ±15% of the requested page count if known; otherwise choose typical lengths for the genre.
- Prefer books within ±10 years of the requested year; if not possible, choose the closest reasonable alternatives.
- Ensure variety while remaining aligned with the requested constraints.
`;

  const userLines = `Genre: ${genre}\nApprox. pages: ${pageAmount}\nTarget year: ${yearPublished}`;

  const promptSearch = buildPrompt(
    "Generate search-based book recommendations.",
    taskRules,
    userLines
  );

  try {
    const result = await model(promptSearch);
    if (result.text) {
      return result.text();
    } else if (typeof result === 'string') {
      return result;
    } else if (result.response && result.response.text) {
      return result.response.text();
    } else {
      throw new Error('Unexpected response format from Gemini API');
    }
  } catch (error) {
    console.error('Gemini API error:', error);
    throw new Error(error.message);
  }
}

const generateRandomRecs = async () => {
  const taskRules = `
- Provide a broad, diverse set across many genres (Fantasy, Science Fiction, Mystery, Romance, Thriller, Literary Fiction, Non-fiction, etc.).
- Mix classic and contemporary titles; include popular bestsellers and lesser-known gems.
- Avoid author and title repetition; ensure genre diversity across the list.
`;

  const userLines = `No specific user input provided.`;

  const prompt = buildPrompt(
    "Generate 50 diverse, high-quality book recommendations for a general audience.",
    taskRules,
    userLines
  );

  try {
    const result = await model(prompt);
    if (result.text) {
      return result.text();
    } else if (typeof result === 'string') {
      return result;
    } else if (result.response && result.response.text) {
      return result.response.text();
    } else {
      throw new Error('Unexpected response format from Gemini API');
    }
  } catch (error) {
    console.error('Gemini API error:', error);
    throw new Error(error.message);
  }
};

module.exports = { generateBookRecs, generateSearch, generateRandomRecs };

