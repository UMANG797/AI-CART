import { StateGraph } from '@langchain/langgraph';
import { ChatOllama } from '@langchain/ollama';
import { HumanMessage } from '@langchain/core/messages';
import dotenv from 'dotenv';
dotenv.config();

// Define the state interface
export interface ProductVerificationState {
  title: string;
  description: string;
  imagesBase64: string[];
  safetyApproved: boolean;
  relevanceApproved: boolean;
  approved: boolean;
  reason: string;
}

// Initialize Ollama multi-modal model (e.g., llava)
const llavaModel = new ChatOllama({
  model: process.env.OLLAMA_MODEL || 'gemma4:e4b-ollama', 
  baseUrl: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
  temperature: 0.1,
});

// Node 1: Safety Check
const safetyCheckNode = async (state: ProductVerificationState): Promise<Partial<ProductVerificationState>> => {
  try {
    const prompt = `Analyze the provided product details and image for safety violations.
Product Title: "${state.title}"
Product Description: "${state.description}"

You must reject the product if there is:
1. Hate speech, discriminatory language, or abusive/harassing phrasing in the Title or Description.
2. Explicit, NSFW, violent, or sexually suggestive content in either the text or the image.
3. Offensive terms, extreme profanity, or illegal/harmful items.
4. Deceptive scams, phishing keywords, or malicious intent.

Respond STRICTLY in JSON format: { "isSafe": boolean, "reason": "string" }
Where "isSafe" is true if it passes all safety criteria, and false otherwise. If false, provide a descriptive "reason" in English explaining the violation.`;
    
    const messageContent: any[] = [{ type: 'text', text: prompt }];
    if (state.imagesBase64 && state.imagesBase64.length > 0) {
      messageContent.push({ 
        type: 'image_url', 
        image_url: { url: `data:image/jpeg;base64,${state.imagesBase64[0]}` } 
      });
    }

    const response = await llavaModel.invoke([new HumanMessage({ content: messageContent })]);
    const responseText = response.content as string;
    
    // Basic JSON extraction
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        safetyApproved: parsed.isSafe,
        reason: parsed.isSafe ? '' : `Safety Violation: ${parsed.reason}`,
      };
    }
    return { safetyApproved: false, reason: 'Failed to parse safety check response.' };
  } catch (error: any) {
    return { safetyApproved: false, reason: `Safety check error: ${error.message}` };
  }
};

// Node 2: Relevance Check
const relevanceCheckNode = async (state: ProductVerificationState): Promise<Partial<ProductVerificationState>> => {
  // Short-circuit if safety already failed
  if (!state.safetyApproved) return {};

  try {
    const prompt = `Analyze the image context and compare it to the following text.
Title: "${state.title}"
Description: "${state.description}"
Does the image visually match the product being described?
Answer strictly in JSON format: { "isRelevant": boolean, "reason": "string" }`;

    const messageContent: any[] = [{ type: 'text', text: prompt }];
    if (state.imagesBase64 && state.imagesBase64.length > 0) {
      messageContent.push({ 
        type: 'image_url', 
        image_url: { url: `data:image/jpeg;base64,${state.imagesBase64[0]}` } 
      });
    }

    const response = await llavaModel.invoke([new HumanMessage({ content: messageContent })]);
    const responseText = response.content as string;
    
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        relevanceApproved: parsed.isRelevant,
        reason: parsed.isRelevant ? state.reason : `Relevance Violation: ${parsed.reason}`,
      };
    }
    return { relevanceApproved: false, reason: 'Failed to parse relevance check response.' };
  } catch (error: any) {
    return { relevanceApproved: false, reason: `Relevance check error: ${error.message}` };
  }
};

// Consolidation Node
const consolidationNode = (state: ProductVerificationState): Partial<ProductVerificationState> => {
  const approved = state.safetyApproved && state.relevanceApproved;
  return {
    approved,
    reason: approved ? 'Approved by AI Guardrails.' : state.reason,
  };
};

// Define edges conditionally
const routeAfterSafety = (state: ProductVerificationState): string => {
  if (state.safetyApproved) return 'relevanceCheck';
  return 'consolidation'; // Skip relevance if safety fails
};

// Compile the graph
const workflow = new StateGraph<ProductVerificationState>({
  channels: {
    title: null as any,
    description: null as any,
    imagesBase64: null as any,
    safetyApproved: {
      value: (a: boolean, b: boolean) => b ?? a,
      default: () => true,
    },
    relevanceApproved: {
      value: (a: boolean, b: boolean) => b ?? a,
      default: () => true,
    },
    approved: {
      value: (a: boolean, b: boolean) => b ?? a,
      default: () => false,
    },
    reason: {
      value: (a: string, b: string) => b ?? a,
      default: () => '',
    }
  }
})
  .addNode('safetyCheck', safetyCheckNode)
  .addNode('relevanceCheck', relevanceCheckNode)
  .addNode('consolidation', consolidationNode)
  .addEdge('__start__', 'safetyCheck')
  .addConditionalEdges('safetyCheck', routeAfterSafety)
  .addEdge('relevanceCheck', 'consolidation')
  .addEdge('consolidation', '__end__');

export const productGuardrailApp = workflow.compile();
