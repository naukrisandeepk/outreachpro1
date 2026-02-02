import { GoogleGenAI, Type } from "@google/genai";
import { SpamCheckResult } from '../types';
import { getGlobalSettings } from './mockService';

const getAiClient = async () => {
    const settings = await getGlobalSettings();
    const apiKey = settings.geminiApiKey;
    if (!apiKey) {
        console.warn("Gemini API Key not configured in Settings");
        return null;
    }
    return new GoogleGenAI({ apiKey });
};

export const generateSubjectLines = async (topic: string, currentBody: string = "", count: number = 3): Promise<string[]> => {
    const ai = await getAiClient();
    if (!ai) return ["Quick Question", "Partnership Opportunity", "Introduction"];

    try {
        const prompt = `
        You are a top-tier cold email copywriter.
        Context/Topic: "${topic}"
        Draft Body Content: "${currentBody}"

        Task: Generate ${count} distinct, high-converting subject lines that relate to the content.
        Constraint: Keep them under 50 characters. Make them look like they were written by a human (lowercase start, casual but professional).
        Avoid spam triggers like "Free", "Urgent", "Click here".
        
        Return only the subject lines as a JSON array of strings.`;

        const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING }
                }
            }
        });
        
        const text = response.text;
        if (!text) return [];
        return JSON.parse(text);
    } catch (error) {
        console.error("Gemini API Error:", error);
        return ["Error generating subjects"];
    }
};

export const optimizeEmailContent = async (currentSubject: string, currentBody: string): Promise<{subject: string, body: string}> => {
    const ai = await getAiClient();
    if (!ai) return { subject: currentSubject, body: currentBody };

    try {
        const prompt = `
        You are an email deliverability expert.
        Rewrite the following draft email to be more human-like, less spammy, and higher converting.
        
        Original Subject: "${currentSubject}"
        Original Body: "${currentBody}"

        Guidelines:
        1. Keep the core message but improve phrasing.
        2. Use natural language variation (sentence shuffling).
        3. Ensure it passes strict spam filters (avoid excessive caps, risky words).
        4. Keep placeholders like {{firstName}} and {{company}} intact.
        
        Return a JSON object with 'subject' and 'body'.`;

        const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        subject: { type: Type.STRING },
                        body: { type: Type.STRING }
                    }
                }
            }
        });
        
        const text = response.text;
        if (!text) return { subject: currentSubject, body: currentBody };
        return JSON.parse(text);
    } catch (error) {
        console.error("Gemini Optimization Error", error);
        return { subject: currentSubject, body: currentBody };
    }
};

export const analyzeSpamScore = async (subject: string, body: string): Promise<SpamCheckResult> => {
    const ai = await getAiClient();
    if (!ai) return { score: 0, warnings: ["API Key not configured"] };

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: `Analyze the following cold email for spam triggers and deliverability issues.
            
            Subject: ${subject}
            Body: ${body}
            
            Return a score from 0 to 10 (0 = safe, 10 = high spam risk) and a list of warnings.`,
             config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        score: { type: Type.NUMBER },
                        warnings: { 
                            type: Type.ARRAY,
                            items: { type: Type.STRING }
                        }
                    }
                }
            }
        });
         const text = response.text;
        if (!text) return { score: 0, warnings: [] };
        return JSON.parse(text);
    } catch (error) {
        console.error("Gemini API Error:", error);
        return { score: 0, warnings: ["Could not analyze spam score."] };
    }
}