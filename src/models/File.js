const mongoose = require('mongoose');

const fileSchema = new mongoose.Schema({
  filename: {
    type: String,
    required: true,
    trim: true
  },
  originalName: {
    type: String,
    required: true
  },
  s3Key: {
    type: String,
    required: true,
    unique: true
  },
  size: {
    type: Number,
    required: true
  },
  mimeType: {
    type: String,
    required: true
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  encrypted: {
    type: Boolean,
    default: true
  },
  shareToken: {
    type: String,
    unique: true,
    sparse: true // Allows null values
  },
  shareExpiry: {
    type: Date
  },
  isPublic: {
    type: Boolean,
    default: false
  },
  downloadCount: {
    type: Number,
    default: 0
  },
  lastAccessed: {
    type: Date
  }
}, {
  timestamps: true
});

// Index for efficient queries
fileSchema.index({ owner: 1, createdAt: -1 });
fileSchema.index({ shareToken: 1 });
fileSchema.index({ s3Key: 1 });

// Method to increment download count
fileSchema.methods.incrementDownload = async function() {
  this.downloadCount += 1;
  this.lastAccessed = new Date();
  await this.save();
};

// Method to check if share link is valid
fileSchema.methods.isShareValid = function() {
  if (!this.shareToken) return false;
  if (!this.shareExpiry) return true; // No expiry set
  return new Date() < this.shareExpiry;
};

module.exports = mongoose.model('File', fileSchema);
