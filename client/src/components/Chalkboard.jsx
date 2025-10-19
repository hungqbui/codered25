import React, { useState, useRef, useEffect } from 'react';
import './Chalkboard.css';
import 'katex/dist/katex.min.css';
import { InlineMath, BlockMath } from 'react-katex';
import CloseIcon from '@mui/icons-material/Close';
import DeleteIcon from '@mui/icons-material/Delete';
import UndoIcon from '@mui/icons-material/Undo';
import MicIcon from '@mui/icons-material/Mic';
import StopIcon from '@mui/icons-material/Stop';
import confetti from 'canvas-confetti';


import Prof from "../assets/prof.png";

import { useSelectedFiles } from '../contexts/SelectedFilesContext.jsx';

import * as audioUtils from '../utils/audio.js';

const Chalkboard = ({ isOpen, onClose, question = null }) => {
    const canvasRef = useRef(null);
    const mediaRecorderRef = useRef(null);
    const audioChunksRef = useRef([]);
    const [isDrawing, setIsDrawing] = useState(false);
    const [context, setContext] = useState(null);
    const [history, setHistory] = useState([]);
    const [historyStep, setHistoryStep] = useState(-1);
    const [isRecording, setIsRecording] = useState(false);
    const [isProcessingAudio, setIsProcessingAudio] = useState(false);
    const [currentAudio, setCurrentAudio] = useState(null); // For playing AI response audio
    const [convoHistory, setConvoHistory] = useState([]);

    const [boardWork, setBoardWork] = useState('');
    const [level, setLevel] = useState(0);
    const [latestTranscript, setLatestTranscript] = useState('');

    const [bob, setBob] = useState("");

    const [success, setSuccess] = useState(false);

    const { selectedFiles } = useSelectedFiles();

    useEffect(() => {
        if (canvasRef.current && isOpen) {
            const canvas = canvasRef.current;
            const ctx = canvas.getContext('2d');
            
            // Set canvas size
            canvas.width = canvas.offsetWidth;
            canvas.height = canvas.offsetHeight;
            
            // Set drawing style
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 3;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            
            setContext(ctx);
            
            // Save initial state
            saveState(ctx);
        }

        return () => {
            setBoardWork('');
            setLatestTranscript('');
            setConvoHistory([]);
            setHistory([]);
            setHistoryStep(-1);
            setLevel(0);
            // Stop any playing audio when component closes
            if (currentAudio) {
                currentAudio.pause();
                currentAudio.currentTime = 0;
            }
        }
    }, [isOpen]);

    // Bob animation when audio is playing
    useEffect(() => {
        if (currentAudio) {
            // Alternate between "left" and "right" every 500ms
            let isLeft = true;
            setBob("left");
            
            const bobInterval = setInterval(() => {
                isLeft = !isLeft;
                setBob(isLeft ? "left" : "right");
            }, 500);

            return () => {
                clearInterval(bobInterval);
                setBob("");
            };
        } else {
            setBob("");
        }
    }, [currentAudio]);

    // Confetti effect when success becomes true
    useEffect(() => {
        if (success) {
            // Trigger confetti celebration
            const duration = 3000; // 3 seconds
            const animationEnd = Date.now() + duration;
            const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 1200 };

            function randomInRange(min, max) {
                return Math.random() * (max - min) + min;
            }

            const interval = setInterval(function() {
                const timeLeft = animationEnd - Date.now();

                if (timeLeft <= 0) {
                    clearInterval(interval);
                    return;
                }

                const particleCount = 50 * (timeLeft / duration);

                // Fire confetti from multiple positions
                confetti({
                    ...defaults,
                    particleCount,
                    origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 }
                });
                confetti({
                    ...defaults,
                    particleCount,
                    origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 }
                });
            }, 250);

            // Reset success after confetti ends
            const resetTimeout = setTimeout(() => {
                setSuccess(false);
            }, duration);

            return () => {
                clearInterval(interval);
                clearTimeout(resetTimeout);
            };
        }
    }, [success]);

    const saveState = (ctx) => {
        if (!ctx) return;
        const canvas = canvasRef.current;
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const newHistory = history.slice(0, historyStep + 1);
        newHistory.push(imageData);
        setHistory(newHistory);
        setHistoryStep(newHistory.length - 1);
    };

    const startDrawing = (e) => {
        if (!context) return;
        
        const rect = canvasRef.current.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        context.beginPath();
        context.moveTo(x, y);
        setIsDrawing(true);
    };

    const draw = (e) => {
        if (!isDrawing || !context) return;
        
        const rect = canvasRef.current.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        context.lineTo(x, y);
        context.stroke();
    };

    const stopDrawing = () => {
        if (isDrawing && context) {
            context.closePath();
            setIsDrawing(false);
            saveState(context);
        }
    };

    const clearCanvas = () => {
        if (!context) return;
        const canvas = canvasRef.current;
        context.clearRect(0, 0, canvas.width, canvas.height);
        saveState(context);
    };

    const undo = () => {
        if (historyStep > 0) {
            const newStep = historyStep - 1;
            setHistoryStep(newStep);
            const canvas = canvasRef.current;
            context.putImageData(history[newStep], 0, 0);
        }
    };

    // Helper function to render text with LaTeX support
    const renderLatex = (text) => {
        if (!text) return null;
        
        const parts = [];
        let lastIndex = 0;
        
        // Match both inline $...$ and display $$...$$ LaTeX
        const regex = /(\$\$[\s\S]+?\$\$|\$[^\$\n]+?\$)/g;
        let match;
        
        while ((match = regex.exec(text)) !== null) {
            // Add text before the LaTeX
            if (match.index > lastIndex) {
                parts.push(text.substring(lastIndex, match.index));
            }
            
            // Add LaTeX rendering
            const latex = match[0];
            if (latex.startsWith('$$') && latex.endsWith('$$')) {
                const math = latex.slice(2, -2).trim();
                parts.push(<BlockMath key={match.index} math={math} />);
            } else {
                const math = latex.slice(1, -1).trim();
                parts.push(<InlineMath key={match.index} math={math} />);
            }
            
            lastIndex = match.index + latex.length;
        }
        
        // Add remaining text
        if (lastIndex < text.length) {
            parts.push(text.substring(lastIndex));
        }
        
        return parts.length > 0 ? parts : text;
    };

    // Voice recording functions
    const startRecording = async () => {
        if (currentAudio) {
            currentAudio.pause();
            currentAudio.currentTime = 0;
        }
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const mediaRecorder = new MediaRecorder(stream);
            mediaRecorderRef.current = mediaRecorder;
            audioChunksRef.current = [];

            mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    audioChunksRef.current.push(event.data);
                }
            };

            mediaRecorder.onstop = async () => {
                const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
                await sendAudioToBackend(audioBlob);
                
                // Stop all tracks
                stream.getTracks().forEach(track => track.stop());
            };

            mediaRecorder.start();
            setIsRecording(true);
        } catch (error) {
            console.error('Error accessing microphone:', error);
            alert('Could not access microphone. Please check permissions.');
        }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
        }
    };

    const sendAudioToBackend = async (audioBlob) => {
        setIsProcessingAudio(true);
        try {
            const data = await audioUtils.sendAudio(audioBlob, 'question.webm', convoHistory, question ? question : {}, selectedFiles.map(doc => doc._id));
            
            // You can add a callback here to handle the response
            if (data.response) {
                console.log(`AI Response:`, data.response);

                const parsedResponse = JSON.parse(data.response);

                // Update board work and transcript
                if (parsedResponse.boardWork) {
                    setBoardWork((parsedResponse.boardWork.at(0) === '$' ? '' : '$') + parsedResponse.boardWork + (parsedResponse.boardWork.at(-1) === '$' ? '' : '$'));
                }
                if (parsedResponse.transcript) {
                    setLatestTranscript(parsedResponse.transcript);
                }
                if (parsedResponse.levelOfUnderstanding) {
                    setLevel(parsedResponse.levelOfUnderstanding);
                }

                if (parsedResponse.success !== undefined) {
                    setSuccess(parsedResponse.success);
                }

                setConvoHistory(prev => {
                    const newHistory = [...prev];
                    newHistory.push({ type: 'user', message: parsedResponse.transcript });
                    newHistory.push({ type: 'assistant', message: parsedResponse.response });
                    return newHistory;
                });

            }

            // Play the audio response if available
            if (data.audioResponse) {
                playAudioResponse(data.audioResponse);
            }
        } catch (error) {
            console.error('Error sending audio:', error);
            alert('Failed to process audio. Please try again.');
        } finally {
            setIsProcessingAudio(false);
        }
    };

    // Play audio response from base64 encoded MP3
    const playAudioResponse = (base64Audio) => {
        try {
            // Stop any currently playing audio
            if (currentAudio) {
                currentAudio.pause();
                currentAudio.currentTime = 0;
            }

            // Convert base64 to blob
            const binaryString = atob(base64Audio);
            const bytes = new Uint8Array(binaryString.length);
            for (let i = 0; i < binaryString.length; i++) {
                bytes[i] = binaryString.charCodeAt(i);
            }
            const audioBlob = new Blob([bytes], { type: 'audio/mp3' });
            const audioUrl = URL.createObjectURL(audioBlob);

            // Create and play audio
            const audio = new Audio(audioUrl);
            setCurrentAudio(audio);
            
            audio.onended = () => {
                URL.revokeObjectURL(audioUrl);
                setCurrentAudio(null);
            };

            audio.play().catch(err => {
                console.error('Error playing audio:', err);
            });
        } catch (error) {
            console.error('Error creating audio from response:', error);
        }
    };

    const handleMouseDown = (e) => {
        e.preventDefault();
        startRecording();
    };

    const handleMouseUp = (e) => {
        e.preventDefault();
        stopRecording();
    };

    if (!isOpen) return null;

    return (
        <div className="chalkboard-overlay" onClick={onClose}>
            <div className="chalkboard-container" onClick={(e) => e.stopPropagation()}>
                <div className="chalkboard-header">
                    <h2 className="chalkboard-title">🖊️ Practice Board</h2>
                    <div className="chalkboard-controls">
                        <button 
                            className="chalkboard-control-btn"
                            onClick={undo}
                            disabled={historyStep <= 0}
                            title="Undo"
                        >
                            <UndoIcon />
                        </button>
                        <button 
                            className="chalkboard-control-btn"
                            onClick={clearCanvas}
                            title="Clear Board"
                        >
                            <DeleteIcon />
                        </button>
                        <button className="chalkboard-close-btn" onClick={onClose}>
                            <CloseIcon />
                        </button>
                    </div>
                </div>

                {/* Question Display */}
                {question && (
                    <div className="chalkboard-question-section">
                        <div className="chalkboard-question-text">
                            {renderLatex(question.question)}
                        </div>
                        {question.options && (
                            <div className="chalkboard-options">
                                {question.options.map((option, idx) => (
                                    <div key={idx} className="chalkboard-option">
                                        <span className="option-label-board">{String.fromCharCode(65 + idx)}.</span>
                                        <span className="option-text-board">{renderLatex(option)}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
                
                <div className="chalkboard-board">
                    <canvas
                        ref={canvasRef}
                        className="chalkboard-canvas"
                        onMouseDown={startDrawing}
                        onMouseMove={draw}
                        onMouseUp={stopDrawing}
                        onMouseLeave={stopDrawing}
                    />

                    {/* Board Work Display - Center of Board */}
                    {boardWork && (
                        <div className="board-work-display">
                            <div className="board-work-content">
                                {renderLatex(boardWork)}
                            </div>
                        </div>
                    )}
                    <img src={Prof} alt="Professor" className={`prof-image ${bob}`} />
                    {/* Transcript Speech Bubble */}
                    {latestTranscript && (
                        <div className="transcript-bubble">
                            <div className="transcript-text">
                                "{renderLatex(latestTranscript)}"
                            </div>
                            <div className="transcript-arrow"></div>
                        </div>
                    )}

                    {/* Understanding Level Bar - Bottom Left */}
                    {level > 0 && (
                        <div className="understanding-level-container">
                            <div className="understanding-label">Understanding Level</div>
                            <div className="understanding-bar">
                                <div 
                                    className={`understanding-fill ${
                                        level < 30 ? 'low' : 
                                        level < 70 ? 'medium' : 
                                        'high'
                                    }`}
                                    style={{ width: `${level}%` }}
                                >
                                    <span className="understanding-percentage">{level}%</span>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Microphone Button */}
                    <div className="chalkboard-mic-container">
                        <button
                            className={`chalkboard-mic-btn ${isRecording ? 'recording' : ''}`}
                            onMouseDown={handleMouseDown}
                            onMouseUp={handleMouseUp}
                            onMouseLeave={handleMouseUp}
                            disabled={isProcessingAudio}
                            title={isRecording ? "Release to stop recording" : "Hold to record"}
                        >
                            {isProcessingAudio ? (
                                <div className="processing-spinner"></div>
                            ) : isRecording ? (
                                <StopIcon />
                            ) : (
                                <MicIcon />
                            )}
                        </button>
                        <div className="chalkboard-mic-hint">
                            {isProcessingAudio ? 'Processing...' : isRecording ? 'Recording... Release to send' : 'Hold to ask question'}
                        </div>
                    </div>
                    
                    <div className="chalkboard-instructions">
                        Click and drag to draw. Hold microphone to ask questions.
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Chalkboard;
