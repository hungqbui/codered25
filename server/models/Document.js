import mongoose from 'mongoose';
import { randomUUID } from 'crypto';

const documentSchema = new mongoose.Schema({
  fileId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'File',
    required: true,
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  content: {
    type: String,
    required: true,
  },
  embedding: {
    type: [Number],
    required: false,
  },
  metadata: {
    pageNumber: {
      type: Number,
    },
    chunkIndex: {
      type: Number,
    },
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

// Index for faster queries
documentSchema.index({ fileId: 1, 'metadata.chunkIndex': 1 });
documentSchema.index({ userId: 1 });
documentSchema.index({ documentId: 1 });

// Vector search index for MongoDB Atlas Vector Search
// This requires MongoDB Atlas with Vector Search enabled
documentSchema.index(
  { embedding: "vector" },
  {
    name: "vector_index",
    key: { embedding: "vector" },
    vectorOptions: {
      type: "knnVector",
      numDimensions: 3072, // OpenAI ada-002 embedding dimension (adjust based on your model)
      similarity: "cosine" // Options: "euclidean", "cosine", "dotProduct"
    }
  }
);

// Update the updatedAt timestamp before saving
documentSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

const Document = mongoose.model('Document', documentSchema);

export default Document;
