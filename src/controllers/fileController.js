const File = require('../models/File');
const User = require('../models/User');
const s3Service = require('../services/s3Service');
const { encryptFile, decryptFile } = require('../utils/encryption');
const { sanitizeFilename } = require('../middleware/validator');
const { v4: uuidv4 } = require('uuid');
const crypto = require('crypto');

/**
 * Upload a file
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
exports.uploadFile = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }
    
    const user = await User.findById(req.user.id);
    const fileSize = req.file.size;
    
    // Check storage limit
    if (!user.hasStorageSpace(fileSize)) {
      return res.status(400).json({
        success: false,
        message: 'Storage limit exceeded',
        storageUsed: user.storageUsed,
        storageLimit: user.storageLimit,
        available: user.storageLimit - user.storageUsed
      });
    }
    
    const originalName = sanitizeFilename(req.file.originalname);
    const fileBuffer = req.file.buffer;
    
    // Encrypt file data
    const encryptedBuffer = encryptFile(fileBuffer);
    
    // Upload to S3
    const uploadResult = await s3Service.uploadToS3(
      encryptedBuffer,
      `${uuidv4()}-${originalName}`,
      req.file.mimetype
    );
    
    // Create file record in database
    const file = await File.create({
      filename: originalName,
      originalName: originalName,
      s3Key: uploadResult.s3Key,
      size: fileSize,
      mimeType: req.file.mimetype,
      owner: user._id,
      encrypted: true
    });
    
    // Update user storage
    await user.updateStorageUsed(fileSize);
    
    res.status(201).json({
      success: true,
      message: 'File uploaded successfully',
      file: {
        id: file._id,
        filename: file.filename,
        size: file.size,
        mimeType: file.mimeType,
        uploadedAt: file.createdAt
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'File upload failed',
      error: error.message
    });
  }
};

/**
 * Download a file
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
exports.downloadFile = async (req, res) => {
  try {
    const file = await File.findById(req.params.fileId);
    
    if (!file) {
      return res.status(404).json({
        success: false,
        message: 'File not found'
      });
    }
    
    // Check if user owns the file
    if (file.owner.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to download this file'
      });
    }
    
    // Download from S3
    const encryptedBuffer = await s3Service.downloadFromS3(file.s3Key);
    
    // Decrypt file
    const decryptedBuffer = decryptFile(encryptedBuffer);
    
    // Increment download count
    await file.incrementDownload();
    
    // Send file
    res.set({
      'Content-Type': file.mimeType,
      'Content-Disposition': `attachment; filename="${file.filename}"`,
      'Content-Length': decryptedBuffer.length
    });
    
    res.send(decryptedBuffer);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'File download failed',
      error: error.message
    });
  }
};

/**
 * List user's files
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
exports.listFiles = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    
    const files = await File.find({ owner: req.user.id })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .select('-s3Key -__v');
    
    const total = await File.countDocuments({ owner: req.user.id });
    
    res.status(200).json({
      success: true,
      files,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve files',
      error: error.message
    });
  }
};

/**
 * Delete a file
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
exports.deleteFile = async (req, res) => {
  try {
    const file = await File.findById(req.params.fileId);
    
    if (!file) {
      return res.status(404).json({
        success: false,
        message: 'File not found'
      });
    }
    
    // Check if user owns the file
    if (file.owner.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to delete this file'
      });
    }
    
    // Delete from S3
    await s3Service.deleteFromS3(file.s3Key);
    
    // Update user storage
    const user = await User.findById(req.user.id);
    await user.updateStorageUsed(-file.size);
    
    // Delete from database
    await File.findByIdAndDelete(req.params.fileId);
    
    res.status(200).json({
      success: true,
      message: 'File deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'File deletion failed',
      error: error.message
    });
  }
};

/**
 * Create share link for a file
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
exports.createShareLink = async (req, res) => {
  try {
    const file = await File.findById(req.params.fileId);
    
    if (!file) {
      return res.status(404).json({
        success: false,
        message: 'File not found'
      });
    }
    
    // Check if user owns the file
    if (file.owner.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to share this file'
      });
    }
    
    // Generate unique share token
    const shareToken = crypto.randomBytes(32).toString('hex');
    
    // Set expiry if provided
    let shareExpiry = null;
    if (req.body.expiryDays) {
      const days = parseInt(req.body.expiryDays);
      shareExpiry = new Date();
      shareExpiry.setDate(shareExpiry.getDate() + days);
    }
    
    // Update file with share token
    file.shareToken = shareToken;
    file.shareExpiry = shareExpiry;
    file.isPublic = true;
    await file.save();
    
    const shareLink = `${req.protocol}://${req.get('host')}/api/files/shared/${shareToken}`;
    
    res.status(200).json({
      success: true,
      message: 'Share link created successfully',
      shareLink,
      expiresAt: shareExpiry
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to create share link',
      error: error.message
    });
  }
};

/**
 * Access file via share link
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
exports.accessSharedFile = async (req, res) => {
  try {
    const file = await File.findOne({ shareToken: req.params.token });
    
    if (!file) {
      return res.status(404).json({
        success: false,
        message: 'Share link not found or expired'
      });
    }
    
    // Check if share link is valid
    if (!file.isShareValid()) {
      return res.status(410).json({
        success: false,
        message: 'Share link has expired'
      });
    }
    
    // Download from S3
    const encryptedBuffer = await s3Service.downloadFromS3(file.s3Key);
    
    // Decrypt file
    const decryptedBuffer = decryptFile(encryptedBuffer);
    
    // Increment download count
    await file.incrementDownload();
    
    // Send file
    res.set({
      'Content-Type': file.mimeType,
      'Content-Disposition': `attachment; filename="${file.filename}"`,
      'Content-Length': decryptedBuffer.length
    });
    
    res.send(decryptedBuffer);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to access shared file',
      error: error.message
    });
  }
};

/**
 * Revoke share link for a file
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
exports.revokeShareLink = async (req, res) => {
  try {
    const file = await File.findById(req.params.fileId);
    
    if (!file) {
      return res.status(404).json({
        success: false,
        message: 'File not found'
      });
    }
    
    // Check if user owns the file
    if (file.owner.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to modify this file'
      });
    }
    
    // Remove share token
    file.shareToken = null;
    file.shareExpiry = null;
    file.isPublic = false;
    await file.save();
    
    res.status(200).json({
      success: true,
      message: 'Share link revoked successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to revoke share link',
      error: error.message
    });
  }
};

/**
 * Get file details
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
exports.getFileDetails = async (req, res) => {
  try {
    const file = await File.findById(req.params.fileId)
      .select('-s3Key -shareToken -__v');
    
    if (!file) {
      return res.status(404).json({
        success: false,
        message: 'File not found'
      });
    }
    
    // Check if user owns the file
    if (file.owner.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to access this file'
      });
    }
    
    res.status(200).json({
      success: true,
      file
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve file details',
      error: error.message
    });
  }
};
