import {  Router } from "express";
import multer from "multer";
import authMiddleware from "../middleware/auth.js";
import { retrieveDocuments } from "../ai/rag.js";
import { generateResponse, shouldGenerateQuiz, generateQuiz, generageAudioResponse } from "../ai/chat.js";
import { textToSpeech } from "../elevenlabs.js";

const router = Router();

// Configure multer for audio file uploads
const storage = multer.memoryStorage();
const upload = multer({ 
    storage: storage,
    limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

router.post("/", authMiddleware, async (req, res) => {
    const { message, fileIds = [], conversationHistory = [], image = null } = req.body;
    const userId = req.user.id;
    try {
        // Retrieve relevant documents based on the user's query and file IDs
        let documents = [];
        if (fileIds)
            documents = await retrieveDocuments(message, userId, fileIds);

        // Check if user wants a quiz (skip quiz check if image is present)
        const wantsQuiz = !image && await shouldGenerateQuiz(message, conversationHistory);

        if (wantsQuiz && documents.length > 0) {
            // Generate quiz based on retrieved documents
            const quiz = await generateQuiz(documents, message, 5, message);
            return res.json({ 
                response: "I've created a quiz for you based on your documents!", 
                quiz: quiz,
                shouldOpenQuiz: true
            });
        }

        // Generate a normal response using the conversation history, retrieved documents, and image
        const response = await generateResponse(message, conversationHistory, documents, image);

        res.json({ response, shouldOpenQuiz: false });
    } catch (error) {
        console.error("Error processing chat request:", error);
        res.status(500).json({ error: "Internal server error" });
    }
});

// Voice recording endpoint
router.post("/voice", authMiddleware, upload.single('audio'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: "No audio file provided" });
        }

        const audioBuffer = req.file.buffer;
        const question = req.body.question || '';
        const conversationHistory = req.body.conversationHistory ? JSON.parse(req.body.conversationHistory) : [];
        
        const fileIds = req.body.fileIds ? JSON.parse(req.body.fileIds) : [];
        const userId = req.user.id;
        let docs = [];
        if (fileIds)
            docs = await retrieveDocuments(question, userId, fileIds);
        
        
        // console.log('Received audio file:', {
        //     size: audioBuffer.length,
        //     mimetype: req.file.mimetype,
        //     question: question
        // });

        // Generate AI response from audio
        const response = await generageAudioResponse(Buffer.from(audioBuffer).toString('base64'), question, docs, conversationHistory);
        
        // Parse the response to get the text
        const parsedResponse = JSON.parse(response);
        
        // Generate speech from the AI response
        let audioResponse = null;
        try {
            const audioBuffer = await textToSpeech(parsedResponse.response);
            // Convert buffer to base64 for transmission
            audioResponse = audioBuffer.toString('base64');
        } catch (audioError) {
            console.error("Error generating audio response:", audioError);
            // Continue without audio if TTS fails
        }

        res.json({ 
            response: response,
            audioResponse: audioResponse, // base64 encoded MP3 audio
            message: "Audio processed successfully."
        });
    } catch (error) {
        console.error("Error processing voice request:", error);
        res.status(500).json({ error: "Internal server error" });
    }
});

export default router;