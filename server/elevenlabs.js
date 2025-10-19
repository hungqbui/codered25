import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";
import dotenv from 'dotenv';

dotenv.config();

const client = new ElevenLabsClient({
    apiKey: process.env.ELEVEN,
});

/**
 * Convert text to speech using ElevenLabs API
 * @param {string} text - The text to convert to speech
 * @returns {Promise<Buffer>} - Audio buffer as MP3
 */
export const textToSpeech = async (text) => {
    try {
        // Remove LaTeX notation for better speech output
        const cleanText = text
            .replace(/\$\$[\s\S]*?\$\$/g, '') // Remove display math
            .replace(/\$[^$]+?\$/g, '') // Remove inline math
            .trim();

        if (!cleanText) {
            throw new Error('No text content after cleaning LaTeX');
        }

        const audio = await client.textToSpeech.convert("JBFqnCBsd6RMkjVDRZzb", {
            outputFormat: "mp3_44100_128",
            text: cleanText,
            modelId: "eleven_turbo_v2_5",
        });

        // Convert the stream to a buffer
        const chunks = [];
        for await (const chunk of audio) {
            chunks.push(chunk);
        }
        return Buffer.concat(chunks);
    } catch (error) {
        console.error('Error in text-to-speech conversion:', error);
        throw error;
    }
};

export default { textToSpeech };