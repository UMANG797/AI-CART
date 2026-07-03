import { ChatOllama } from '@langchain/ollama';

const model = new ChatOllama({
  baseUrl: process.env.OLLAMA_BASE_URL || "http://localhost:11434",
  model: process.env.OLLAMA_MODEL || "gemma4:e4b",
  temperature: 0.1, // Low temp for more deterministic output
});

export const validateAndScoreReview = async (comment: string): Promise<{ approved: boolean, reason?: string, score?: number, translatedComment?: string }> => {
  const prompt = `You are an AI moderator and sentiment analyzer for a shopping platform.
Evaluate the following user review, which might be in any language.
First, check if the review is verbally abusive, toxic, spam, or contains hate speech. If it does, you MUST reject it. Be very strict about this. Do not accept abusive comments.
Second, if it is safe and not abusive, analyze the sentiment of the review and provide a strict score between 0.0 (very bad) and 1.0 (very good).
Third, if the review is NOT in English, translate it to English. If it is already in English, you can leave the translation empty.

Provide your response in strict JSON format with the following keys:
"isApproved": boolean (true if safe, false if toxic/spam/abusive)
"rejectionReason": string (if not approved, briefly explain why. If approved, empty string)
"sentimentScore": number (between 0.0 and 1.0. Required if approved)
"translatedComment": string (the English translation of the review if it was not in English, otherwise empty string)

Review to evaluate: "${comment}"

Output ONLY valid JSON. No markdown, no backticks.`;

  try {
    const response = await model.invoke(prompt);
    let content = response.content;
    if (typeof content !== 'string') {
        content = JSON.stringify(content);
    }
    
    console.log("Raw AI Response:", content);

    // Extract JSON from potential surrounding text
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
        throw new Error("Could not find JSON object in response");
    }
    content = jsonMatch[0];
    
    const result = JSON.parse(content);
    
    if (result.isApproved) {
        return {
            approved: true,
            score: typeof result.sentimentScore === 'number' ? result.sentimentScore : 0.5,
            translatedComment: result.translatedComment || undefined
        };
    } else {
        return {
            approved: false,
            reason: result.rejectionReason || "Review contains inappropriate or abusive language."
        };
    }
  } catch (error) {
    console.error("AI Review Validation Error:", error);
    // Fail safe: approve neutrally if AI fails
    return {
        approved: true,
        score: 0.5
    };
  }
};

export const generateProsAndCons = async (reviews: string[]): Promise<{ pros: string[], cons: string[] }> => {
    if (reviews.length === 0) {
        return { pros: [], cons: [] };
    }

    const reviewsText = reviews.join(" | ");

    const prompt = `You are an AI product analyst. Read the following user reviews for a product.
Based ONLY on these reviews, summarize exactly 3 pros (positive aspects) and exactly 3 cons (negative aspects) of the product.
Keep each pro and con short, ideally under 10 words.
If there are no cons mentioned, output generic placeholders or try to deduce a minor flaw.
If there are no pros mentioned, deduce a minor positive or use a placeholder.
You MUST output exactly 3 pros and 3 cons.

Provide your response in strict JSON format with the following keys:
"pros": array of 3 strings
"cons": array of 3 strings

Reviews: "${reviewsText}"

Output ONLY valid JSON. No markdown, no backticks.`;

    try {
        const response = await model.invoke(prompt);
        let content = response.content;
        if (typeof content !== 'string') {
            content = JSON.stringify(content);
        }
        
        console.log("Raw AI Pros/Cons Response:", content);

        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
            throw new Error("Could not find JSON object in response");
        }
        content = jsonMatch[0];
        
        const result = JSON.parse(content);
        
        return {
            pros: Array.isArray(result.pros) ? result.pros.slice(0, 3) : [],
            cons: Array.isArray(result.cons) ? result.cons.slice(0, 3) : [],
        };
    } catch (error) {
        console.error("AI Pros/Cons Generation Error:", error);
        return { pros: [], cons: [] };
    }
};

export const translateReviewText = async (comment: string): Promise<string> => {
    const prompt = `You are an expert translator. Translate the following user review to English. If it is already in English or mostly English, just return the text as is.
Return strictly the translated text and nothing else. No conversational text.
Review: "${comment}"`;
    try {
        const response = await model.invoke(prompt);
        let content = response.content;
        if (typeof content !== 'string') {
            content = JSON.stringify(content);
        }
        return content.trim();
    } catch (error) {
        console.error("AI Translation Error:", error);
        return "";
    }
};
