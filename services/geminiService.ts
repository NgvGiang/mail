import { GoogleGenAI, Type } from "@google/genai";
import { EmailOptions, GeneratedResponse } from '../types';

const getClient = (apiKey?: string) => {
  const key = apiKey || process.env.API_KEY;
  if (!key) {
    console.error("API Key is missing");
    throw new Error("API Key is missing. Please provide a valid Google Gemini API Key.");
  }
  return new GoogleGenAI({ apiKey: key });
};

export const generateEmail = async (
  userPrompt: string, 
  options: EmailOptions,
  apiKey?: string
): Promise<GeneratedResponse> => {
  const ai = getClient(apiKey);
  
  const stylesText = options.styles.length > 0 ? options.styles.join(', ') : 'Professional';
  const emojiInstruction = options.useEmoji ? "Include appropriate emojis." : "Do NOT use emojis.";
  
  let formatInstruction = "";
  if (options.format === 'Chat') {
    formatInstruction = "Format the output as a chat message (like for Messenger, Zalo, WhatsApp). Keep it conversational and natural for instant messaging. The 'subject' field in JSON should be empty or a short summary.";
  } else if (options.format === 'Markdown') {
    formatInstruction = "Format the output in Markdown. Use placeholders in square brackets like [Name], [Date], [Company] for any details that the user needs to fill in. The 'subject' field can be a document title.";
  } else {
    formatInstruction = "Format the output as a standard Email. The 'subject' field should be a professional email subject line.";
  }

  const systemInstruction = `You are an expert AI copywriter. 
  Your task is to write content based on the user's input.
  
  Configuration:
  - Format: ${options.format}
  - Target Language: ${options.language}
  - Length: ${options.length}
  - Tone/Style: ${stylesText}
  - ${emojiInstruction}
  - Do NOT generate any images.
  
  ${formatInstruction}

  Return the response in JSON format with two fields: 'subject' (string) and 'body' (string).`;

  console.log("%c--- FINAL PROMPT LOG ---", "color: #4ade80; font-weight: bold;");
  console.log("%cSystem Instructions:", "color: #818cf8; font-weight: bold;", "\n", systemInstruction);
  console.log("%cUser Input:", "color: #818cf8; font-weight: bold;", "\n", userPrompt);
  console.log("------------------------");

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: userPrompt,
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            subject: { type: Type.STRING },
            body: { type: Type.STRING }
          },
          required: ["subject", "body"]
        }
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("No response generated");
    }

    return JSON.parse(text) as GeneratedResponse;
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};