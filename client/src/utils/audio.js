import axios from "./init.js";

export const sendAudio = async (audioBlob, fileName = 'audio.webm', conversationHistory = [], question = {}, fileIds = []) => {
    try {
        const formData = new FormData();
        formData.append('audio', audioBlob, fileName);
        formData.append('conversationHistory', JSON.stringify(conversationHistory));
        formData.append('question', JSON.stringify(question));
        formData.append('fileIds', JSON.stringify(fileIds));
        const response = await axios.post("/chat/voice", formData, {
            headers: {
                'Content-Type': 'multipart/form-data'
            }
        });
        return response.data;
    } catch (error) {
        console.error("Error sending audio:", error);
        throw error;
    }
};