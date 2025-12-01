import { GoogleGenAI, Chat, Content } from "@google/genai";
import { Message, ModelType } from '../types';

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

// Helper to convert internal message format to Gemini history format
const mapMessagesToHistory = (messages: Message[]): Content[] => {
  return messages.map((msg) => ({
    role: msg.role,
    parts: [{ text: msg.content }],
  }));
};

export const createChatSession = (history: Message[] = [], modelName: string = ModelType.FLASH): Chat => {
  return ai.chats.create({
    model: modelName,
    history: mapMessagesToHistory(history),
    config: {
      systemInstruction: "You are a helpful AI assistant running on a retro 1980s computer terminal. Your responses should be concise, helpful, and formatted nicely in Markdown. Occasionally use computer metaphors or retro-tech slang if appropriate, but prioritize clarity.",
    }
  });
};

export const sendMessageStream = async (
  chat: Chat, 
  message: string, 
  onChunk: (text: string) => void
): Promise<string> => {
  let fullResponse = "";
  
  try {
    const result = await chat.sendMessageStream({ message });
    
    for await (const chunk of result) {
      const text = chunk.text;
      if (text) {
        fullResponse += text;
        onChunk(text);
      }
    }
  } catch (error) {
    console.error("Gemini stream error:", error);
    throw error;
  }
  
  return fullResponse;
};