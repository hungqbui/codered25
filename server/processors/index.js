import * as mathpix from "../mathpixsdk.js"
import path from 'path';
import fs from 'fs/promises';
import { fileURLToPath } from 'url';
import { randomUUID } from 'crypto';

import File from '../models/File.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Main document processor that routes to specific processors based on file type
 * @param {Buffer} buffer - The file buffer
 * @param {string} mimetype - The MIME type of the file
 * @param {string} originalname - The original filename
 * @param {string} userId - The authenticated user's ID
 * @returns {Object} Processed result
 */
export const processDocument = async (buffer, mimetype, originalname, userId) => {
  const extension = path.extname(originalname).toLowerCase();
  
  try {
    // Process based on MIME type or extension
    if (mimetype === 'application/pdf' || mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || extension === '.docx') {
      // Save the file to uploads directory
      const uploadsDir = path.join(__dirname, '..', 'uploads');
      await fs.mkdir(uploadsDir, { recursive: true });
      const uuid = randomUUID();
      const filePath = path.join(uploadsDir, `${uuid}_${originalname}`);
      await fs.writeFile(filePath, buffer);
      
      console.log(filePath);

      const file = await File.create({
        uuid: uuid,
        originalName: originalname,
        fileName: path.basename(filePath),
        filePath: filePath,
        mimeType: mimetype,
        size: buffer.length,
        userId: userId,
        status: 'processing',
        uploadedAt: new Date()
      });

      const id = await mathpix.pdfUpload(filePath);

      console.log("Mathpix ID:", id);

      const result = await mathpix.parsedLines(id);
      
      // Update file status to completed
      file.processedData = result;
      file.status = 'completed';
      file.processedAt = new Date();
      await file.save();
      
      return [result, file._id];
    } 
    else if (mimetype === 'text/plain' || extension === '.txt') {
      return processText(buffer);
    } 
    else if (
      mimetype.startsWith('image/') || 
      ['.png', '.jpg', '.jpeg', '.gif', '.bmp', '.tiff'].includes(extension)
    ) {
      const uri = await processImage(buffer, mimetype);
      return utils.img2latex(uri);
    } 
    else {
      return {
        success: false,
        error: `Unsupported file type: ${mimetype}`,
        supportedTypes: ['PDF', 'DOCX', 'TXT', 'Images (PNG, JPG, etc.)']
      };
    }
  } catch (error) {
    console.error('Document processing error:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

