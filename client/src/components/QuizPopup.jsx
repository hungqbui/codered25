import React, { useState } from 'react';
import './QuizPopup.css';
import 'katex/dist/katex.min.css';
import { InlineMath, BlockMath } from 'react-katex';
import CloseIcon from '@mui/icons-material/Close';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import Chalkboard from './Chalkboard.jsx';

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
            // Display math (block)
            const math = latex.slice(2, -2).trim();
            parts.push(<BlockMath key={match.index} math={math} />);
        } else if (latex.startsWith('$') && latex.endsWith('$')) {
            // Inline math
            const math = latex.slice(1, -1).trim();
            parts.push(<InlineMath key={match.index} math={math} />);
        }
        
        lastIndex = match.index + match[0].length;
    }
    
    // Add remaining text
    if (lastIndex < text.length) {
        parts.push(text.substring(lastIndex));
    }
    
    return parts.length > 0 ? parts : text;
};

const QuizPopup = ({ quiz, onClose }) => {
    const [currentQuestion, setCurrentQuestion] = useState(0);
    const [selectedAnswers, setSelectedAnswers] = useState({});
    const [showResults, setShowResults] = useState(false);
    const [score, setScore] = useState(0);
    const [chalkboardQuestion, setChalkboardQuestion] = useState(null);


    if (!quiz || !quiz.questions || quiz.questions.length === 0) {
        return (
            <div className="quiz-popup-overlay" onClick={onClose}>
                <div className="quiz-popup" onClick={(e) => e.stopPropagation()}>
                    <div className="quiz-header">
                        <h2>Error</h2>
                        <button className="close-btn" onClick={onClose}>
                            <CloseIcon />
                        </button>
                    </div>
                    <p>No quiz data available</p>
                </div>
            </div>
        );
    }

    const handleAnswerSelect = (answerIndex) => {
        if (showResults) return;
        setSelectedAnswers({
            ...selectedAnswers,
            [currentQuestion]: answerIndex
        });
    };

    const handleNext = () => {
        if (currentQuestion < quiz.questions.length - 1) {
            setCurrentQuestion(currentQuestion + 1);
        }
    };

    const handlePrevious = () => {
        if (currentQuestion > 0) {
            setCurrentQuestion(currentQuestion - 1);
        }
    };

    const handleSubmit = () => {
        let correctCount = 0;
        quiz.questions.forEach((question, index) => {
            if (selectedAnswers[index] === question.correctAnswer) {
                correctCount++;
            }
        });
        setScore(correctCount);
        setShowResults(true);
    };

    const handleOpenChalkboard = (questionData, index) => {
        setChalkboardQuestion({
            ...questionData,
            index: index,
            userAnswer: selectedAnswers[index],
            isCorrect: selectedAnswers[index] === questionData.correctAnswer
        });
    };

    const handleCloseChalkboard = () => {
        setChalkboardQuestion(null);
    };

    const handleRetry = () => {
        setCurrentQuestion(0);
        setSelectedAnswers({});
        setShowResults(false);
        setScore(0);
    };

    const question = quiz.questions[currentQuestion];
    const isAnswered = selectedAnswers[currentQuestion] !== undefined;
    const allAnswered = quiz.questions.every((_, index) => selectedAnswers[index] !== undefined);

    return (
        <div className="quiz-popup-overlay" onClick={onClose}>
            <div className="quiz-popup" onClick={(e) => e.stopPropagation()}>
                <div className="quiz-header">
                    <h2>{quiz.title || 'Quiz'}</h2>
                    <button className="close-btn" onClick={onClose}>
                        <CloseIcon />
                    </button>
                </div>

                {!showResults ? (
                    <>
                        <div className="quiz-progress">
                            <span>Question {currentQuestion + 1} of {quiz.questions.length}</span>
                            <div className="progress-bar">
                                <div 
                                    className="progress-fill" 
                                    style={{ width: `${((currentQuestion + 1) / quiz.questions.length) * 100}%` }}
                                />
                            </div>
                        </div>

                        <div className="quiz-content">
                            <h3 className="question-text">{renderLatex(question.question)}</h3>
                            <div className="answers-list">
                                {question.options.map((option, index) => (
                                    <button
                                        key={index}
                                        className={`answer-option ${selectedAnswers[currentQuestion] === index ? 'selected' : ''}`}
                                        onClick={() => handleAnswerSelect(index)}
                                    >
                                        <span className="option-letter">{String.fromCharCode(65 + index)}</span>
                                        <span className="option-text">{renderLatex(option)}</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="quiz-navigation">
                            <button 
                                className="nav-btn secondary" 
                                onClick={handlePrevious}
                                disabled={currentQuestion === 0}
                            >
                                Previous
                            </button>
                            
                            {currentQuestion === quiz.questions.length - 1 ? (
                                <button 
                                    className="nav-btn primary" 
                                    onClick={handleSubmit}
                                    disabled={!allAnswered}
                                >
                                    Submit Quiz
                                </button>
                            ) : (
                                <button 
                                    className="nav-btn primary" 
                                    onClick={handleNext}
                                    disabled={!isAnswered}
                                >
                                    Next
                                </button>
                            )}
                        </div>
                    </>
                ) : (
                    <div className="quiz-results">
                        <div className="score-circle">
                            <div className="score-text">
                                <span className="score-number">{score}</span>
                                <span className="score-total">/ {quiz.questions.length}</span>
                            </div>
                        </div>
                        <h3>Quiz Completed!</h3>
                        <p className="score-percentage">
                            You scored {Math.round((score / quiz.questions.length) * 100)}%
                        </p>

                        <div className="answers-review">
                            <h4>Review Your Answers</h4>
                            {quiz.questions.map((q, index) => {
                                const isCorrect = selectedAnswers[index] === q.correctAnswer;
                                return (
                                    <div key={index} className="review-item">
                                        <div className="review-header">
                                            {isCorrect ? (
                                                <CheckCircleIcon className="icon-correct" />
                                            ) : (
                                                <CancelIcon className="icon-wrong" />
                                            )}
                                            <span className="review-question">Q{index + 1}: {renderLatex(q.question)}</span>
                                        </div>
                                        <div className="review-answer">
                                            <p>Your answer: <strong>{renderLatex(q.options[selectedAnswers[index]])}</strong></p>
                                            {!isCorrect && (
                                                <p className="correct-answer">
                                                    Correct answer: <strong>{renderLatex(q.options[q.correctAnswer])}</strong>
                                                </p>
                                            )}
                                            {q.explanation && (
                                                <p className="explanation">{renderLatex(q.explanation)}</p>
                                            )}
                                            <button 
                                                className="chalkboard-btn"
                                                onClick={() => handleOpenChalkboard(q, index)}
                                            >
                                                📝 Practice This
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="results-actions">
                            <button className="nav-btn secondary" onClick={handleRetry}>
                                Retry Quiz
                            </button>
                            <button className="nav-btn primary" onClick={onClose}>
                                Close
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Chalkboard Component */}
            <Chalkboard
                isOpen={chalkboardQuestion !== null}
                onClose={handleCloseChalkboard}
                question={chalkboardQuestion}
            />
        </div>
    );
};

export default QuizPopup;
