const { GoogleGenerativeAI } = require('@google/generative-ai')

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY)



// GoogleGenerativeAI setup
const MODEL_NAME = "models/gemini-2.5-flash-lite";

const model = async (prompt) => {
  try {
    
    const genModel = genAI.getGenerativeModel({ 
      model: MODEL_NAME,
      generationConfig: {
        temperature: 0.1,
      },
    });
    
    const result = await genModel.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    
    // Ensure we return the text content
    return {
      text: () => text,
      response: response
    };
  } catch (error) {
    console.error('Gemini model error:', error);
    throw error;
  }
}

module.exports = model;