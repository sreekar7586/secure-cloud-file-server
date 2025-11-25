const { body, param, validationResult } = require('express-validator');

/**
 * Middleware to handle validation errors
 */
exports.handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map(err => ({
        field: err.path,
        message: err.msg
      }))
    });
  }
  
  next();
};

/**
 * Validation rules for user registration
 */
exports.validateRegister = [
  body('username')
    .trim()
    .isLength({ min: 3, max: 50 })
    .withMessage('Username must be between 3 and 50 characters')
    .matches(/^[a-zA-Z0-9_-]+$/)
    .withMessage('Username can only contain letters, numbers, hyphens, and underscores'),
  
  body('email')
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, and one number')
];

/**
 * Validation rules for user login
 */
exports.validateLogin = [
  body('email')
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  
  body('password')
    .notEmpty()
    .withMessage('Password is required')
];

/**
 * Validation rules for password update
 */
exports.validatePasswordUpdate = [
  body('currentPassword')
    .notEmpty()
    .withMessage('Current password is required'),
  
  body('newPassword')
    .isLength({ min: 8 })
    .withMessage('New password must be at least 8 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('New password must contain at least one uppercase letter, one lowercase letter, and one number')
];

/**
 * Validation rules for file upload
 */
exports.validateFileUpload = [
  body('filename')
    .optional()
    .trim()
    .isLength({ min: 1, max: 255 })
    .withMessage('Filename must be between 1 and 255 characters')
    .matches(/^[a-zA-Z0-9._-]+$/)
    .withMessage('Filename contains invalid characters')
];

/**
 * Validation rules for file ID parameter
 */
exports.validateFileId = [
  param('fileId')
    .isMongoId()
    .withMessage('Invalid file ID format')
];

/**
 * Validation rules for share token
 */
exports.validateShareToken = [
  param('token')
    .isLength({ min: 1 })
    .withMessage('Share token is required')
];

/**
 * Validation rules for creating share link
 */
exports.validateCreateShare = [
  body('expiryDays')
    .optional()
    .isInt({ min: 1, max: 365 })
    .withMessage('Expiry days must be between 1 and 365')
];

/**
 * Sanitize filename to prevent path traversal
 */
exports.sanitizeFilename = (filename) => {
  // Remove path separators and parent directory references
  return filename
    .replace(/[/\\]/g, '')
    .replace(/\.\./g, '')
    .replace(/^\./, '')
    .trim();
};

/**
 * Validate file type based on MIME type
 */
exports.isValidFileType = (mimeType, allowedTypes = []) => {
  if (allowedTypes.length === 0) {
    // If no specific types are required, allow most common types
    const dangerousTypes = [
      'application/x-msdownload',
      'application/x-sh',
      'application/x-executable'
    ];
    return !dangerousTypes.includes(mimeType);
  }
  
  return allowedTypes.includes(mimeType);
};
