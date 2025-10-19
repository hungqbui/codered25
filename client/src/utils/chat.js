import axios from "./init.js";

export const sendMessage = async (message, fileIds = [], conversationHistory = [], image = null) => {
    try {
        const response = await axios.post("/chat", {
            message,
            fileIds,
            conversationHistory,
            image: image ? {
                data: image.data,
                type: image.type,
                name: image.name
            } : null
        });
        return response.data; // Return full response object including quiz data
    } catch (error) {
        console.error("Error sending message:", error);
        throw error;
    }
};