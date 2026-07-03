import { ChatOllama } from '@langchain/ollama';
import { HumanMessage } from '@langchain/core/messages';
import dotenv from 'dotenv';
dotenv.config();

const ollamaModel = new ChatOllama({
  model: process.env.OLLAMA_MODEL || 'gemma4:e4b-ollama',
  baseUrl: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
  temperature: 0.1, // low temperature for deterministic categorization
});

export interface SearchProductDto {
  id: string;
  title: string;
  description: string;
  price: number;
}

export interface SmartSearchResult {
  perfect: string[];
  partial: string[];
  none: string[];
}

export const analyzeProductsForSearch = async (
  query: string,
  products: SearchProductDto[]
): Promise<SmartSearchResult> => {
  if (!products || products.length === 0) {
    return { perfect: [], partial: [], none: [] };
  }

  try {
    const productsJson = JSON.stringify(products);
    const prompt = `You are an intelligent product search engine assistant.
A user has submitted the following search query: "${query}"

Here is a list of available products in JSON format, which includes their prices:
${productsJson}

Your task is to analyze each product against the user's query and categorize its ID into one of three buckets:
1. "perfect": The product perfectly matches all core requirements of the user's query, including EXACT price constraints. (e.g., if query says "socks less than 250", the product MUST be socks AND the price MUST strictly be < 250. If price is 250 or more, it is NOT perfect.)
2. "partial": The product partially matches the query (e.g., it is socks but the price is too high; or it fits the price but is a different item).
3. "none": The product has completely nothing to do with the query.

You MUST respond strictly with a valid JSON object matching this exact structure:
{
  "perfect": ["product_id_1", "product_id_2"],
  "partial": ["product_id_3"],
  "none": ["product_id_4"]
}

Do not include any markdown formatting, explanations, or text outside the JSON object. Just return the raw JSON object.`;

    const response = await ollamaModel.invoke([new HumanMessage({ content: prompt })]);
    const responseText = response.content as string;

    // Simple robust JSON extraction
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("Could not parse JSON from model output");
    }

    const result = JSON.parse(jsonMatch[0]);

    return {
      perfect: Array.isArray(result.perfect) ? result.perfect : [],
      partial: Array.isArray(result.partial) ? result.partial : [],
      none: Array.isArray(result.none) ? result.none : [],
    };
  } catch (error) {
    console.error('Smart Search Error:', error);
    // Fallback: put everything in "none" or "partial" if the AI fails
    return {
      perfect: [],
      partial: [],
      none: products.map(p => p.id),
    };
  }
};
