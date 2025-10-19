import { GoogleGenAI } from '@google/genai';

import dotenv from 'dotenv';

dotenv.config({ path: "../.env" });

const genai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
});

/**
 * Analyzes if the user is requesting a quiz
 */
export const shouldGenerateQuiz = async (question, history = []) => {
    const prompt = `Analyze if the user is requesting a quiz, test, or practice questions.
Look for keywords like: "quiz", "test", "practice", "questions", "assess", "check my understanding", etc.

Recent conversation:
${history.slice(-3).join("\n")}

Current message:
${question}

Respond with ONLY "YES" if they want a quiz, or "NO" if they don't.`;

    const response = await genai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt
    });

    const answer = response.text.trim().toUpperCase();
    return answer.includes('YES');
};

/**
 * Generates a quiz based on document context
 */
export const generateQuiz = async (docs = [], topic = "", numQuestions = 5, query = "") => {
    const context = docs.map(doc => doc.pageContent).join("\n\n");

    const prompt = `Generate a quiz with 5 (unless specified) multiple choice questions based on the following content${topic ? ` focusing on: ${topic}` : ''}.

Content:
${context}

Request:
${query}

Create a JSON object with this EXACT structure (no markdown, no extra text):
{
  "title": "Quiz title here",
  "questions": [
    {
      "question": "Question text here?",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctAnswer": 0,
      "explanation": "Brief explanation of why this is correct"
    }
  ]
}

IMPORTANT LaTeX Formatting Requirements:
- Use LaTeX notation for ALL mathematical expressions, formulas, equations, and symbols
- Wrap inline math with single dollar signs: $x^2 + y^2 = z^2$
- Wrap display/block math with double dollar signs: $$\\int_0^\\infty e^{-x} dx = 1$$
- Use proper LaTeX syntax for:
  * Fractions: $\\frac{numerator}{denominator}$
  * Superscripts: $x^2$, subscripts: $x_i$
  * Greek letters: $\\alpha$, $\\beta$, $\\theta$
  * Square roots: $\\sqrt{x}$, $\\sqrt[n]{x}$
  * Integrals: $\\int$, $\\sum$, $\\prod$
  * Matrices: Use \\begin{matrix}...\\end{matrix}
  * Equations: $E = mc^2$, $F = ma$
- Apply LaTeX to questions, options, AND explanations
- Regular text should remain as plain text
- Mix LaTeX and plain text naturally

Requirements:
- Each question must have exactly 4 options
- correctAnswer is the index (0-3) of the correct option
- Make questions challenging but fair
- Include clear explanations with LaTeX where appropriate
- Return ONLY valid JSON, no other text`;

    const response = await genai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
            responseMimeType: 'application/json'
        }
    });

    let quizText = response.text.trim();

    // Remove markdown code blocks if present
    quizText = quizText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();

    try {
        const quiz = JSON.parse(quizText);
        return quiz;
    } catch (error) {
        console.error("Failed to parse quiz JSON:", error);
        console.error("Response was:", quizText);
        throw new Error("Failed to generate valid quiz format");
    }
};

export const generateResponse = async (question, history = [], docs = [], image = null) => {

    const prompt = `Use the following pieces of context to answer the user's question.
If you don't know the answer, just say that you don't know, don't try to make up an answer.

IMPORTANT Formatting Requirements:

1. Markdown Formatting:
- Use **bold** for emphasis and important terms
- Use *italic* for definitions or subtle emphasis
- Use numbered lists (1., 2., 3.) for steps or sequential items
- Use bullet points (-, *, +) for non-sequential lists
- Use \`code\` for variable names, functions, or short code snippets
- Use \`\`\`language for multi-line code blocks
- Use > for blockquotes or important notes
- Use headings (##, ###) to organize longer responses
- Use --- for horizontal rules to separate sections

2. LaTeX Formatting:
- Use LaTeX notation for ALL mathematical expressions, formulas, equations, and symbols
- Wrap inline math with single dollar signs: $x^2 + y^2 = z^2$
- Wrap display/block math with double dollar signs: $$\\int_0^\\infty e^{-x} dx = 1$$
- Use proper LaTeX syntax for:
  * Fractions: $\\frac{a}{b}$
  * Superscripts: $x^2$, subscripts: $x_i$
  * Greek letters: $\\alpha$, $\\beta$, $\\pi$, $\\theta$
  * Square roots: $\\sqrt{x}$
  * Integrals: $\\int_a^b f(x) dx$
  * Summations: $\\sum_{i=1}^n i$
  * Equations: $E = mc^2$, $F = ma$, $a^2 + b^2 = c^2$
  * Trigonometry: $\\sin(x)$, $\\cos(x)$, $\\tan(x)$

3. Structure:
- Combine Markdown and LaTeX seamlessly
- Use Markdown for text structure and organization
- Use LaTeX for all mathematical content
- Keep responses clear, well-organized, and easy to read

History:
${history.join("\n")}

Context:
${docs.map(doc => doc.pageContent).join("\n\n")}

Question:
${question}

${image ? 'Note: User has provided an image. Analyze the image and incorporate your findings into the answer.' : ''}

Helpful Answer (use LaTeX for all math):`

    // Build the content array for the API call
    const contents = [];

    // Add text prompt
    contents.push({
        role: 'user',
        parts: [{ text: prompt }]
    });

    // Add image if present
    if (image && image.data) {
        // Extract base64 data (remove data:image/xxx;base64, prefix)
        const base64Data = image.data.split(',')[1];
        const mimeType = image.type || 'image/jpeg';

        contents[0].parts.push({
            inlineData: {
                mimeType: mimeType,
                data: base64Data
            }
        });
    }

    const response = await genai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: contents
    });
    return response.text;
};

export const generageAudioResponse = async (base64Audio, question, docs = [], history = []) => {
    question = JSON.parse(question);

    const sys_prompt = `You are a helpful tutor that is assisting a student. The student is talking directly to you. Walk through this problem by providing a step-by-step explanation and do not give the whole answer to the user, instead just guide them and assess their understanding.
    
    The current question from the student is:
    ${question.question}

    ${question["options"].map((opt, idx) => `${String.fromCharCode(65 + idx)}. ${opt}`).join("\n")}

    History:
    ${history.map(h => `${h.role}: ${h.message}`).join("\n\n")}


    Output format:
    {
        "transcript": required string, transcription of what the student said in the audio (convert into latex where appropriate, and follows the formatting requirements especially making the math display by using $...$),
        "response": required string, tutor response to guide the student step-by-step (make sure this is only readable text, do not include latex and make sure to spell any math term out instead of its symbol ex: t times dt instead of $t\\cdot dt$, f instead of $\\mathbf{f}),
        "boardWork": required string, any LaTeX formatted equations or expressions (make sure to make it very short and follows the formatting requirements especially making the math display by using $...$ ),
        "levelOfUnderstanding": required number, assessing the student's level of understanding from 1-100 based on the their questioning,
        "success": required boolean, true once the student has understood the concept and is ready to move on 
    }

    Context:
${docs.map(doc => doc.pageContent).join("\n\n")}
    `

    // Build contents array properly
    const contents = [];
    
    // Add the current user message with system prompt and audio
    contents.push({
        role: 'user',
        parts: [
            { text: sys_prompt + "\n\nGuide the student step-by-step" },
            {
                inlineData: {
                    mimeType: 'audio/webm',
                    data: base64Audio
                }
            }
        ]
    });

    const response = await genai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: contents,
        config: {
            responseMimeType: "application/json",
            responseJsonSchema: {
                type: "object",
                properties: {
                    transcript: { type: "string" },
                    response: { type: "string" },
                    boardWork: { type: "string" },
                    levelOfUnderstanding: { type: "number" },
                    success: { type: "boolean" }
                },
                required: ["transcript", "response", "boardWork", "levelOfUnderstanding", "success"]
            }
        }
    });
    return response.text;

}