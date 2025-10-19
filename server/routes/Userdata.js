import { Router } from "express";
import authMiddleware from "../middleware/auth.js";
import File from "../models/File.js";
import Document from "../models/Document.js";

const router = Router();

// @route   GET api/userdata/files
// @desc    Get all files uploaded by the authenticated user
// @access  Private
router.get("/files", authMiddleware, async (req, res) => {
  try {
    const files = await File.find({ userId: req.user.id })
      .select('-filePath') // Exclude file path for security
      .sort({ uploadedAt: -1 }); // Most recent first

    res.json({
      success: true,
      count: files.length,
      files
    });
  } catch (err) {
    console.error('Error fetching files:', err.message);
    res.status(500).json({ 
      success: false,
      msg: 'Server error while fetching files' 
    });
  }
});

// @route   GET api/userdata/files/:fileId
// @desc    Get a specific file by ID for the authenticated user
// @access  Private
router.get("/files/:fileId", authMiddleware, async (req, res) => {
  try {
    const file = await File.findOne({ 
      _id: req.params.fileId,
      userId: req.user.id 
    }).select('-filePath'); // Exclude file path for security

    if (!file) {
      return res.status(404).json({ 
        success: false,
        msg: 'File not found' 
      });
    }

    res.json({
      success: true,
      file
    });
  } catch (err) {
    console.error('Error fetching file:', err.message);
    
    // Handle invalid ObjectId format
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ 
        success: false,
        msg: 'File not found' 
      });
    }
    
    res.status(500).json({ 
      success: false,
      msg: 'Server error while fetching file' 
    });
  }
});

// @route   GET api/userdata/files/:fileId/documents
// @desc    Get all document chunks for a specific file
// @access  Private
router.get("/files/:fileId/documents", authMiddleware, async (req, res) => {
  try {
    // First verify the file belongs to the user
    const file = await File.findOne({ 
      _id: req.params.fileId,
      userId: req.user.id 
    });

    if (!file) {
      return res.status(404).json({ 
        success: false,
        msg: 'File not found' 
      });
    }

    // Get all documents for this file
    const documents = await Document.find({ 
      fileId: req.params.fileId,
      userId: req.user.id 
    })
    .select('-embedding') // Exclude embeddings to reduce response size
    .sort({ 'metadata.chunkIndex': 1 }); // Order by chunk index

    res.json({
      success: true,
      count: documents.length,
      file: {
        id: file._id,
        uuid: file.uuid,
        originalName: file.originalName,
        fileName: file.fileName
      },
      documents
    });
  } catch (err) {
    console.error('Error fetching documents:', err.message);
    
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ 
        success: false,
        msg: 'File not found' 
      });
    }
    
    res.status(500).json({ 
      success: false,
      msg: 'Server error while fetching documents' 
    });
  }
});

// @route   GET api/userdata/files/uuid/:uuid
// @desc    Get a specific file by UUID for the authenticated user
// @access  Private
router.get("/files/uuid/:uuid", authMiddleware, async (req, res) => {
  try {
    const file = await File.findOne({ 
      uuid: req.params.uuid,
      userId: req.user.id 
    }).select('-filePath');

    if (!file) {
      return res.status(404).json({ 
        success: false,
        msg: 'File not found' 
      });
    }

    res.json({
      success: true,
      file
    });
  } catch (err) {
    console.error('Error fetching file by UUID:', err.message);
    res.status(500).json({ 
      success: false,
      msg: 'Server error while fetching file' 
    });
  }
});

// @route   GET api/userdata/stats
// @desc    Get user's file statistics
// @access  Private
router.get("/stats", authMiddleware, async (req, res) => {
  try {
    const totalFiles = await File.countDocuments({ userId: req.user.id });
    const totalDocuments = await Document.countDocuments({ userId: req.user.id });
    
    const filesByStatus = await File.aggregate([
      { $match: { userId: req.user.id } },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    const totalSize = await File.aggregate([
      { $match: { userId: req.user.id } },
      { $group: { _id: null, totalSize: { $sum: '$size' } } }
    ]);

    res.json({
      success: true,
      stats: {
        totalFiles,
        totalDocuments,
        totalSize: totalSize[0]?.totalSize || 0,
        filesByStatus: filesByStatus.reduce((acc, item) => {
          acc[item._id] = item.count;
          return acc;
        }, {})
      }
    });
  } catch (err) {
    console.error('Error fetching stats:', err.message);
    res.status(500).json({ 
      success: false,
      msg: 'Server error while fetching statistics' 
    });
  }
});

export default router;
