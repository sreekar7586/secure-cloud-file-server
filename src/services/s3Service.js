const { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand, HeadObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const config = require('../config/config');
const { v4: uuidv4 } = require('uuid');

// Initialize S3 client
const s3Client = new S3Client({
  region: config.aws.region,
  credentials: {
    accessKeyId: config.aws.accessKeyId,
    secretAccessKey: config.aws.secretAccessKey
  }
});

/**
 * Upload file to S3
 * @param {Buffer} fileBuffer - File data to upload
 * @param {String} filename - Name of the file
 * @param {String} mimeType - MIME type of the file
 * @returns {Object} Upload result with S3 key and location
 */
exports.uploadToS3 = async (fileBuffer, filename, mimeType) => {
  try {
    // Generate unique S3 key
    const s3Key = `uploads/${uuidv4()}-${filename}`;
    
    const params = {
      Bucket: config.aws.s3BucketName,
      Key: s3Key,
      Body: fileBuffer,
      ContentType: mimeType,
      ServerSideEncryption: 'AES256', // S3 server-side encryption
      Metadata: {
        'original-filename': filename,
        'upload-date': new Date().toISOString()
      }
    };
    
    const command = new PutObjectCommand(params);
    await s3Client.send(command);
    
    return {
      success: true,
      s3Key,
      location: `s3://${config.aws.s3BucketName}/${s3Key}`
    };
  } catch (error) {
    throw new Error(`S3 upload failed: ${error.message}`);
  }
};

/**
 * Download file from S3
 * @param {String} s3Key - S3 object key
 * @returns {Buffer} File data
 */
exports.downloadFromS3 = async (s3Key) => {
  try {
    const params = {
      Bucket: config.aws.s3BucketName,
      Key: s3Key
    };
    
    const command = new GetObjectCommand(params);
    const response = await s3Client.send(command);
    
    // Convert stream to buffer
    const chunks = [];
    for await (const chunk of response.Body) {
      chunks.push(chunk);
    }
    
    return Buffer.concat(chunks);
  } catch (error) {
    throw new Error(`S3 download failed: ${error.message}`);
  }
};

/**
 * Delete file from S3
 * @param {String} s3Key - S3 object key
 * @returns {Boolean} Success status
 */
exports.deleteFromS3 = async (s3Key) => {
  try {
    const params = {
      Bucket: config.aws.s3BucketName,
      Key: s3Key
    };
    
    const command = new DeleteObjectCommand(params);
    await s3Client.send(command);
    
    return true;
  } catch (error) {
    throw new Error(`S3 delete failed: ${error.message}`);
  }
};

/**
 * Check if file exists in S3
 * @param {String} s3Key - S3 object key
 * @returns {Boolean} Existence status
 */
exports.fileExistsInS3 = async (s3Key) => {
  try {
    const params = {
      Bucket: config.aws.s3BucketName,
      Key: s3Key
    };
    
    const command = new HeadObjectCommand(params);
    await s3Client.send(command);
    
    return true;
  } catch (error) {
    if (error.name === 'NotFound') {
      return false;
    }
    throw new Error(`S3 head object failed: ${error.message}`);
  }
};

/**
 * Generate pre-signed URL for temporary file access
 * @param {String} s3Key - S3 object key
 * @param {Number} expiresIn - URL expiration time in seconds (default: 3600)
 * @returns {String} Pre-signed URL
 */
exports.generatePresignedUrl = async (s3Key, expiresIn = 3600) => {
  try {
    const params = {
      Bucket: config.aws.s3BucketName,
      Key: s3Key
    };
    
    const command = new GetObjectCommand(params);
    const url = await getSignedUrl(s3Client, command, { expiresIn });
    
    return url;
  } catch (error) {
    throw new Error(`Failed to generate pre-signed URL: ${error.message}`);
  }
};

/**
 * Get file metadata from S3
 * @param {String} s3Key - S3 object key
 * @returns {Object} File metadata
 */
exports.getFileMetadata = async (s3Key) => {
  try {
    const params = {
      Bucket: config.aws.s3BucketName,
      Key: s3Key
    };
    
    const command = new HeadObjectCommand(params);
    const response = await s3Client.send(command);
    
    return {
      contentType: response.ContentType,
      contentLength: response.ContentLength,
      lastModified: response.LastModified,
      metadata: response.Metadata
    };
  } catch (error) {
    throw new Error(`Failed to get file metadata: ${error.message}`);
  }
};

module.exports.s3Client = s3Client;
