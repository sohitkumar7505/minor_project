import { createRequire } from 'module';
import mammoth from 'mammoth';

const require = createRequire(import.meta.url);

// ✅ Correct import for pdf-parse v2+
const { PDFParse } = require('pdf-parse');

/**
 * Extract raw text from PDF or DOCX
 */
export async function extractRawText(buffer, mimeType) {
    // ---- PDF ----
    if (mimeType === 'application/pdf') {
        const parser = new PDFParse({ data: buffer });
        const result = await parser.getText();
        await parser.destroy(); // IMPORTANT
        return result.text;
    }

    // ---- DOCX ----
    if (
        mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
        mimeType === 'application/msword'
    ) {
        const result = await mammoth.extractRawText({ buffer });
        return result.value;
    }

    throw new Error('Unsupported file type');
}

/**
 * Simple resume parsing
 */
export function parseResumeText(text) {
    const lowerText = text.toLowerCase();

    const techSkills = [
        'javascript', 'react', 'node', 'express',
        'mongodb', 'python', 'sql', 'aws'
    ];

    const softSkills = [
        'communication', 'teamwork', 'leadership'
    ];

    const extractedTech = techSkills.filter(s => lowerText.includes(s));
    const extractedSoft = softSkills.filter(s => lowerText.includes(s));

    const email =
        text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-z]{2,}/)?.[0] || '';

    const phone =
        text.match(/\+?\d[\d\s-]{8,}/)?.[0] || '';

    const name = text.split('\n')[0]?.trim() || '';

    return {
        personalInfo: { name, email, phone, location: '' },
        skills: {
            technical: extractedTech,
            soft: extractedSoft
        },
        professional: {
            experienceLevel: 'Fresher',
            preferredDomains: ['Software Development']
        }
    };
}

/**
 * Mock vector embedding
 */
export function generateVectorEmbedding(text) {
    return Array.from({ length: 128 }, () => Math.random());
}








