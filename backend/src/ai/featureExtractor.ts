import { ChatOllama } from '@langchain/ollama';
import { HumanMessage } from '@langchain/core/messages';
import dotenv from 'dotenv';
dotenv.config();

const ollamaModel = new ChatOllama({
  model: process.env.OLLAMA_MODEL || 'gemma4:e4b-ollama',
  baseUrl: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
  temperature: 0.1,
});

export const extractFeaturesFromDescription = async (title: string, description: string): Promise<Record<string, string>> => {
  try {
    const prompt = `You are an AI product data extraction assistant.
I will give you a product title and description. You need to extract key features like gender, color, season, material, target audience, style, or any other important categorical attribute you can find.

Product Title: "${title}"
Product Description: "${description}"

Your task is to respond strictly with a valid JSON object mapping the feature name to the feature value. 
For example, if the description says "great red and green socks for woman for winter season", you should return:
{
  "gender": "woman",
  "color": "red, green",
  "season": "winter",
  "category": "socks"
}

Do not include any markdown formatting, explanations, or text outside the JSON object. Keep the keys simple and concise. If no specific features are found, return an empty JSON object {}.`;

    const response = await ollamaModel.invoke([new HumanMessage({ content: prompt })]);
    const responseText = response.content as string;

    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("Could not parse JSON from model output");
    }

    const result = JSON.parse(jsonMatch[0]);
    return result;
  } catch (error) {
    console.error('Feature Extraction Error:', error);
    return {}; // fallback to empty if it fails
  }
};
