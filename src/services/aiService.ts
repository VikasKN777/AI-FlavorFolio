import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

export const aiService = {
  // General tasks
  async generateRecipe(prompt: string) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Generate a detailed recipe based on this prompt: ${prompt}. Return the result in JSON format.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              ingredients: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              },
              instructions: { type: Type.STRING, description: "Markdown formatted instructions" },
              prepTime: { type: Type.NUMBER },
              cookTime: { type: Type.NUMBER },
              servings: { type: Type.NUMBER },
              tags: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              }
            },
            required: ["title", "ingredients", "instructions"]
          }
        }
      });

      return JSON.parse(response.text || '{}');
    } catch (error) {
      console.error("AI Generation Error:", error);
      throw error;
    }
  },

  // Complex tasks
  async analyzeRecipe(recipe: any) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3.1-pro-preview",
        contents: `Analyze this recipe and provide nutritional insights, potential allergens, and pairing suggestions: ${JSON.stringify(recipe)}`,
      });
      return response.text || '';
    } catch (error) {
      console.error("AI Analysis Error:", error);
      throw error;
    }
  },

  // Fast tasks
  async suggestTags(title: string, description: string) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3.1-flash-lite-preview",
        contents: `Suggest 5 relevant tags for a recipe titled "${title}" with description "${description}". Return only the tags separated by commas.`,
      });
      return response.text || '';
    } catch (error) {
      console.error("AI Tag Suggestion Error:", error);
      throw error;
    }
  },

  // Multi-turn chat
  createChat() {
    return ai.chats.create({ 
      model: "gemini-3-flash-preview",
      config: {
        systemInstruction: "You are FlavorBot, a friendly and expert culinary assistant for FlavorFolio. You help users with cooking tips, recipe substitutions, meal planning, and kitchen hacks. Keep your tone encouraging and professional."
      }
    });
  }
};
