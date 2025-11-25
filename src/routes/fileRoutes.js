const express = require('express');
const router = express.Router();
const multer = require('multer');
const fileController = require('../controllers/fileController');
const { authenticate } = require('../middleware/auth');
const { uploadLimiter, downloadLimiter } = require('../middleware/rateLimiter');
const {
  validateFileId,
  validateShareToken,
  validateCreateShare,
  handleValidationErrors
} = require('../middleware/validator');
const config = require('../config/config');

// Configure multer for memory storage
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: config.upload.maxFileSize
  },
  fileFilter: (req, file, cb) => {
    // Block certain dangerous file types
    const dangerousMimeTypes = [
      'application/x-msdownload',
      'application/x-sh',
      'application/x-executable'
    ];
    
    if (dangerousMimeTypes.includes(file.mimetype)) {
      return cb(new Error('File type not allowed'), false);
    }
    
    cb(null, true);
  }
});

/**
 * @route   POST /api/files/upload
 * @desc    Upload a file
 * @access  Private
 */
router.post(
  '/upload',
  authenticate,
  uploadLimiter,
  upload.single('file'),
  fileController.uploadFile
);

/**
 * @route   GET /api/files
 * @desc    List user's files
 * @access  Private
 */
router.get(
  '/',
  authenticate,
  fileController.listFiles
);

/**
 * @route   GET /api/files/:fileId
 * @desc    Get file details
 * @access  Private
 */
router.get(
  '/:fileId',
  authenticate,
  validateFileId,
  handleValidationErrors,
  fileController.getFileDetails
);

/**
 * @route   GET /api/files/:fileId/download
 * @desc    Download a file
 * @access  Private
 */
router.get(
  '/:fileId/download',
  authenticate,
  downloadLimiter,
  validateFileId,
  handleValidationErrors,
  fileController.downloadFile
);

/**
 * @route   DELETE /api/files/:fileId
 * @desc    Delete a file
 * @access  Private
 */
router.delete(
  '/:fileId',
  authenticate,
  validateFileId,
  handleValidationErrors,
  fileController.deleteFile
);

/**
 * @route   POST /api/files/:fileId/share
 * @desc    Create share link for a file
 * @access  Private
 */
router.post(
  '/:fileId/share',
  authenticate,
  validateFileId,
  validateCreateShare,
  handleValidationErrors,
  fileController.createShareLink
);

/**
 * @route   DELETE /api/files/:fileId/share
 * @desc    Revoke share link for a file
 * @access  Private
 */
router.delete(
  '/:fileId/share',
  authenticate,
  validateFileId,
  handleValidationErrors,
  fileController.revokeShareLink
);

/**
 * @route   GET /api/files/shared/:token
 * @desc    Access file via share link
 * @access  Public
 */
router.get(
  '/shared/:token',
  downloadLimiter,
  validateShareToken,
  handleValidationErrors,
  fileController.accessSharedFile
);

// Error handler for multer
router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: `File too large. Maximum size is ${config.upload.maxFileSize / 1024 / 1024}MB`
      });
    }
    
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
  
  if (error) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
  
  next();
});

module.exports = router;
