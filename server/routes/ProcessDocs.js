import express from 'express';
import multer from 'multer';
import { processDocument } from '../processors/index.js';
import authMiddleware from '../middleware/auth.js';
import { getEmbedding } from '../ai/embedding.js';
import Document from '../models/Document.js';
import File from '../models/File.js';

const router = express.Router();

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({
    storage: storage,
    limits: {
        fileSize: 10 * 1024 * 1024 // 10MB limit
    }
});

// POST route to handle single file upload
router.post('/upload', authMiddleware, upload.single('file'), async (req, res) => {
    try {
        console.log(req.file)
        if (!req.file) {
            return res.status(400).json({
                success: false,
                error: 'No file uploaded.'
            });
        }

        const { buffer, originalname, mimetype, size } = req.file;

        console.log(`File received: ${originalname}, type: ${mimetype}, size: ${size} bytes`);

        // Process the document using the appropriate processor
        const [processingResult, mongo_id] = await processDocument(buffer, mimetype, originalname, req.user.id);

        for (let page = 0; page < processingResult.pages.length; page++) {
            let block = "";
            let batch = [];

            for (let line = 0; line < processingResult.pages[page].lines.length; line++) {
                if (block.length > 2500) {
                    batch.push(block);
                    block = "";
                }
                if (processingResult.pages[page].lines[line].text.trim())
                    block += processingResult.pages[page].lines[line].text.trim() + " ";
            }
            if (block.length > 0) {
                batch.push(block);
            }

            const embeddings = await getEmbedding(batch);

            for (let i = 0; i < embeddings.length; i++) {
                console.log(`Done embedding for page ${page + 1}, chunk ${i + 1} out of ${batch.length}`);

                const doc = new Document({
                    fileId: mongo_id,
                    content: batch[i],
                    userId: req.user.id,
                    embedding: embeddings[i].values,
                    createdAt: new Date(),
                    metadata: {
                        pageNumber: page + 1,
                        chunkIndex: i
                    }
                });
                await doc.save();
            }
        }

        res.status(200).json({
            data: {
                _id: mongo_id,
                originalName: originalname,
                mimetype: mimetype,
                size: size,
                processing: processingResult
            }
        });

    } catch (error) {
        console.error('Error uploading file:', error);
        res.status(500).json({
            success: false,
            error: 'Error uploading file: ' + error.message
        });
    }
});

router.delete('/:fileId', authMiddleware, async (req, res) => {
    try {
        const fileId = req.params.fileId;
        
        // Delete all document chunks associated with the file
        await Document.deleteMany({ fileId: fileId, userId: req.user.id });
        
        // Delete the file record itself
        await File.deleteOne({ _id: fileId, userId: req.user.id });

        res.status(200).json({
            success: true,
            msg: 'File and documents deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting file:', error);
        res.status(500).json({
            success: false,
            error: 'Error deleting file: ' + error.message
        });
    }
});

export default router;
