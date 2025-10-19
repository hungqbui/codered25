import React, { useState, useContext, useEffect } from 'react';
import { AuthContext } from '../contexts/AuthContext.jsx';
import { useSelectedFiles } from '../contexts/SelectedFilesContext.jsx';
import './Home.css';
import FileUploadPopup from '../components/FileUploadPopup.jsx';
import QuizPopup from '../components/QuizPopup.jsx';
import Chalkboard from '../components/Chalkboard.jsx';
import SendIcon from '@mui/icons-material/Send';
import Add from '@mui/icons-material/Add';
import QuizIcon from '@mui/icons-material/Quiz';
import CreateIcon from '@mui/icons-material/Create';
import FileListing from '../components/FileListing.jsx';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';

import * as fileUtils from '../utils/fileprocessing.js';
import * as chatUtils from '../utils/chat.js';

const Home = () => {
    const { logout } = useContext(AuthContext);
    const [files, setFiles] = useState([]);
    const [messages, setMessages] = useState([]);
    const [inputMessage, setInputMessage] = useState('');
    const [isPopupOpen, setIsPopupOpen] = useState(false);
    const [isQuizOpen, setIsQuizOpen] = useState(false);
    const [currentQuiz, setCurrentQuiz] = useState(null);
    const [isLoadingQuiz, setIsLoadingQuiz] = useState(false);
    const [isLoadingChat, setIsLoadingChat] = useState(false);
    const [pastedImage, setPastedImage] = useState(null); // Store pasted image data
    const [isChalkboardOpen, setIsChalkboardOpen] = useState(false);

    const { selectedFiles } = useSelectedFiles();

    useEffect(() => {
        const loadUserFiles = async () => {
            try {
                const data = await fileUtils.fetchUserFiles();
                setFiles(data.files);
            } catch (error) {
                console.error("Failed to fetch user files:", error);
            }
        };
        loadUserFiles();
    }, []);

    // Compress image to reduce payload size
    const compressImage = (file, maxWidth = 1024, maxHeight = 1024, quality = 0.7) => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = (event) => {
                const img = new Image();
                img.src = event.target.result;
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    let width = img.width;
                    let height = img.height;

                    // Calculate new dimensions while maintaining aspect ratio
                    if (width > height) {
                        if (width > maxWidth) {
                            height = Math.round((height * maxWidth) / width);
                            width = maxWidth;
                        }
                    } else {
                        if (height > maxHeight) {
                            width = Math.round((width * maxHeight) / height);
                            height = maxHeight;
                        }
                    }

                    canvas.width = width;
                    canvas.height = height;

                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, width, height);

                    // Convert to JPEG for better compression
                    canvas.toBlob(
                        (blob) => {
                            const compressedReader = new FileReader();
                            compressedReader.onload = (e) => {
                                resolve({
                                    data: e.target.result,
                                    type: 'image/jpeg',
                                    name: `compressed-${file.name.replace(/\.[^.]+$/, '.jpg')}`
                                });
                            };
                            compressedReader.onerror = reject;
                            compressedReader.readAsDataURL(blob);
                        },
                        'image/jpeg',
                        quality
                    );
                };
                img.onerror = reject;
            };
            reader.onerror = reject;
        });
    };

    // Handle paste event for images
    const handlePaste = async (e) => {
        const items = e.clipboardData?.items;
        if (!items) return;

        for (let i = 0; i < items.length; i++) {
            const item = items[i];
            
            // Check if the item is an image
            if (item.type.indexOf('image') !== -1) {
                e.preventDefault();
                const file = item.getAsFile();
                
                try {
                    // Compress the image before storing
                    const compressedImage = await compressImage(file);
                    setPastedImage(compressedImage);
                } catch (error) {
                    console.error("Error compressing image:", error);
                    // Fallback to original if compression fails
                    const reader = new FileReader();
                    reader.onload = (event) => {
                        const base64Data = event.target.result;
                        setPastedImage({
                            data: base64Data,
                            type: file.type,
                            name: `pasted-image-${Date.now()}.${file.type.split('/')[1]}`
                        });
                    };
                    reader.readAsDataURL(file);
                }
                break;
            }
        }
    };

    // Remove pasted image
    const removePastedImage = () => {
        setPastedImage(null);
    };

    const handleFileUpload = async (uploadedFiles) => {
        setFiles([...files, ...uploadedFiles]);
        try {
            const res = await fileUtils.uploadFile(uploadedFiles[0].file);
            setFiles(prev => {
                prev = prev.filter(f => f !== uploadedFiles[0]);
                return [...prev, res.data];
            });
            console.log("File uploaded successfully:", res);
        } catch (error) {
            console.error("File upload failed:", error);
            setFiles(files.filter(f => f !== uploadedFiles[0]));
        }

    };

    const handleSendMessage = (e) => {
        e.preventDefault();
        if (inputMessage.trim() || pastedImage) {
            // Prepare message with image if present
            const messageData = {
                text: inputMessage,
                image: pastedImage,
                sender: 'user',
                timestamp: new Date()
            };
            
            setMessages([...messages, messageData]);
            const userMessage = inputMessage;
            const imageToSend = pastedImage;
            setInputMessage('');
            setPastedImage(null);
            setIsLoadingChat(true);

            // Send message to chat API with image
            chatUtils.sendMessage(userMessage, selectedFiles.map(f => f._id), messages.map(m => m.text), imageToSend)
                .then(response => {
                    setIsLoadingChat(false);
                    setMessages(prev => [...prev, { text: response.response, sender: 'bot', timestamp: new Date() }]);

                    // Check if AI decided to generate a quiz
                    if (response.shouldOpenQuiz && response.quiz) {
                        setCurrentQuiz(response.quiz);
                        setIsQuizOpen(true);
                    }
                })
                .catch(error => {
                    console.error("Chat error:", error);
                    setIsLoadingChat(false);
                    setMessages(prev => [...prev, { text: "Error: Unable to get response from assistant.", sender: 'bot', timestamp: new Date() }]);
                });
        }
    };

    const handleDeleteFile = async (_id) => {
        const temp = files.find(file => file._id === _id);
        setFiles(files.filter(file => file._id !== _id));
        try {
            await fileUtils.deleteFile(_id);
            console.log("File deleted successfully");
        } catch (error) {
            console.error("File deletion failed:", error);
            setFiles(prev => [...prev, temp]);
        }
    };

    const handleRequestQuiz = async () => {
        if (selectedFiles.length === 0) {
            alert('Please select at least one file to generate a quiz from.');
            return;
        }

        setIsLoadingQuiz(true);
        try {
            // Send a direct request to generate a quiz
            setMessages(prev => [
                ...prev,
                { text: "Create a quiz based on the selected documents", sender: 'user', timestamp: new Date() }
            ]);
            setIsLoadingChat(true);
            const response = await chatUtils.sendMessage(
                "Create a quiz based on the selected documents",
                selectedFiles.map(f => f._id),
                messages.map(m => m.text)
            );
            setIsLoadingChat(false);
            if (response.quiz) {
                setCurrentQuiz(response.quiz);
                setIsQuizOpen(true);
                // Add message to chat history
                setMessages(prev => [
                    ...prev,
                    { text: response.response, sender: 'bot', timestamp: new Date() }
                ]);
            } else {
                alert('Unable to generate quiz. Please try again.');
            }
        } catch (error) {
            console.error("Quiz generation error:", error);
            alert('Failed to generate quiz. Please check your connection and try again.');
        } finally {
            setIsLoadingQuiz(false);
        }
    };

    return (
        <div className="home-container">
            {/* Sidebar */}
            <div className="sidebar">
                <div className="sidebar-header">
                    <h3>Uploaded Files</h3>
                    <button className="upload-btn" onClick={() => setIsPopupOpen(true)}>
                        <Add />
                    </button>
                </div>
                <div className="file-list">
                    {files.length === 0 ? (
                        <p className="no-files">No files uploaded</p>
                    ) : (
                        files.map((file, index) => (
                            <FileListing key={index} file={file} onDelete={handleDeleteFile} isLoading={file.isLoading ? true : false} />
                        ))
                    )}
                </div>

                {/* Quiz and Chalkboard Buttons */}
                <div className="sidebar-footer">
                    <button
                        className="quiz-btn"
                        onClick={handleRequestQuiz}
                        disabled={isLoadingQuiz || selectedFiles.length === 0}
                    >
                        <QuizIcon />
                        <span>{isLoadingQuiz ? 'Generating...' : 'Generate Quiz'}</span>
                    </button>
                    {selectedFiles.length === 0 && (
                        <p className="quiz-hint">Select files to generate a quiz</p>
                    )}
                    
                    <button
                        className="chalkboard-open-btn"
                        onClick={() => setIsChalkboardOpen(true)}
                    >
                        <CreateIcon />
                        <span>Open Practice Board</span>
                    </button>
                </div>
            </div>

            {/* Main Chat Area */}
            <div className="chat-container">
                <div className="chat-header">
                    <h2>Math Assistant</h2>
                    <button onClick={logout} className="logout-btn">
                        Logout
                    </button>
                </div>

                <div className="messages-container">
                    {messages.length === 0 ? (
                        <div className="welcome-message">
                            <h3>👋 Welcome!</h3>
                            <p>Start a conversation or upload files to get started.</p>
                        </div>
                    ) : (
                        <>
                            {messages.map((message, index) => (
                                <div
                                    key={index}
                                    className={`message ${message.sender === 'user' ? 'user-message' : 'bot-message'}`}
                                >
                                    <div className="message-content">
                                        {message.image && (
                                            <div className="message-image">
                                                <img src={message.image.data} alt={message.image.name} />
                                            </div>
                                        )}
                                        {message.text && (
                                            <ReactMarkdown
                                                remarkPlugins={[remarkGfm, remarkMath]}
                                                rehypePlugins={[rehypeKatex]}
                                            >
                                                {message.text}
                                            </ReactMarkdown>
                                        )}
                                    </div>
                                </div>
                            ))}
                            {isLoadingChat && (
                                <div className="message bot-message loading-message">
                                    <div className="message-content">
                                        <div className="typing-indicator">
                                            <span></span>
                                            <span></span>
                                            <span></span>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </div>

                <form className="input-container" onSubmit={handleSendMessage}>
                    <div className="input-wrapper">
                        {pastedImage && (
                            <div className="pasted-image-preview">
                                <img src={pastedImage.data} alt="Pasted" />
                                <button 
                                    type="button" 
                                    className="remove-image-btn"
                                    onClick={removePastedImage}
                                    title="Remove image"
                                >
                                    ×
                                </button>
                            </div>
                        )}
                        <input
                            type="text"
                            value={inputMessage}
                            onChange={(e) => setInputMessage(e.target.value)}
                            onPaste={handlePaste}
                            placeholder="Type your message or paste an image (Ctrl+V)..."
                            className="message-input"
                        />
                    </div>
                    <button type="submit" className="send-btn" disabled={!inputMessage.trim() && !pastedImage}>
                        <SendIcon />
                    </button>
                </form>
            </div>

            {isPopupOpen && (
                <FileUploadPopup
                    onClose={() => setIsPopupOpen(false)}
                    onFileUpload={handleFileUpload}
                />
            )}

            {isQuizOpen && currentQuiz && (
                <QuizPopup
                    quiz={currentQuiz}
                    onClose={() => {
                        setIsQuizOpen(false);
                        setCurrentQuiz(null);
                    }}
                />
            )}

            <Chalkboard
                isOpen={isChalkboardOpen}
                onClose={() => setIsChalkboardOpen(false)}
            />
        </div>
    );
};

export default Home;
