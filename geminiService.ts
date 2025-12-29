
import { GoogleGenAI } from "@google/genai";
import { Language } from "../types.ts";
import { getSystemPrompt } from "../constants.tsx";

export class GeminiService {
  private getApiKey(): string | undefined {
    // Thử lấy từ process.env (Vercel) hoặc import.meta.env
    return (typeof process !== 'undefined' ? process.env.API_KEY : undefined);
  }

  private getClient() {
    const apiKey = this.getApiKey();
    if (!apiKey) {
      throw new Error("MISSING_API_KEY");
    }
    return new GoogleGenAI({ apiKey });
  }

  async chatWithGrounding(message: string, lang: Language): Promise<{ text: string; sources: any[] }> {
    try {
      const ai = this.getClient();
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: message,
        config: {
          systemInstruction: getSystemPrompt(lang),
          tools: [{ googleSearch: {} }],
        },
      });
      
      const text = response.text || (lang === 'vi' ? "Phản hồi rỗng." : "Empty response.");
      const sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks
        ?.filter(chunk => chunk.web)
        .map((chunk: any) => ({
          title: chunk.web?.title || 'Source',
          uri: chunk.web?.uri || '#'
        })) || [];
      
      return { text, sources };
    } catch (error: any) {
      console.error("Gemini Critical Error:", error);
      return { 
        text: lang === 'vi' ? "Lỗi kết nối lõi thần kinh. Vui lòng kiểm tra API Key." : "Neural core connection failed. Please check API Key.", 
        sources: [] 
      };
    }
  }

  async generateConceptArt(prompt: string): Promise<string | null> {
    try {
      const ai = this.getClient();
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [{ text: `High-tech UI concept, futuristic, theme: ${prompt}` }]
        },
        config: {
          imageConfig: { aspectRatio: "16:9" }
        }
      });

      const parts = response.candidates?.[0]?.content?.parts;
      if (!parts) return null;

      for (const part of parts) {
        if (part.inlineData) {
          return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
      return null;
    } catch (error) {
      return null;
    }
  }
}

export const gemini = new GeminiService();
