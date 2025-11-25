const crypto = require('crypto');
const config = require('../config/config');

// AES-256-GCM encryption constants
const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16; // 128 bits
const AUTH_TAG_LENGTH = 16; // 128 bits
const KEY_LENGTH = 32; // 256 bits

/**
 * Encrypts data using AES-256-GCM
 * @param {Buffer} buffer - The data to encrypt
 * @returns {Object} Object containing encrypted data, IV, and auth tag
 */
function encrypt(buffer) {
  try {
    // Generate a random initialization vector
    const iv = crypto.randomBytes(IV_LENGTH);
    
    // Get encryption key from config (must be 32 bytes)
    const key = Buffer.from(config.encryption.key, 'hex');
    
    if (key.length !== KEY_LENGTH) {
      throw new Error('Encryption key must be 32 bytes (64 hex characters)');
    }
    
    // Create cipher
    const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
    
    // Encrypt the data
    const encrypted = Buffer.concat([
      cipher.update(buffer),
      cipher.final()
    ]);
    
    // Get authentication tag
    const authTag = cipher.getAuthTag();
    
    return {
      encrypted,
      iv,
      authTag
    };
  } catch (error) {
    throw new Error(`Encryption failed: ${error.message}`);
  }
}

/**
 * Decrypts data using AES-256-GCM
 * @param {Buffer} encrypted - The encrypted data
 * @param {Buffer} iv - The initialization vector
 * @param {Buffer} authTag - The authentication tag
 * @returns {Buffer} Decrypted data
 */
function decrypt(encrypted, iv, authTag) {
  try {
    // Get encryption key from config
    const key = Buffer.from(config.encryption.key, 'hex');
    
    if (key.length !== KEY_LENGTH) {
      throw new Error('Encryption key must be 32 bytes (64 hex characters)');
    }
    
    // Create decipher
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    
    // Set authentication tag
    decipher.setAuthTag(authTag);
    
    // Decrypt the data
    const decrypted = Buffer.concat([
      decipher.update(encrypted),
      decipher.final()
    ]);
    
    return decrypted;
  } catch (error) {
    throw new Error(`Decryption failed: ${error.message}`);
  }
}

/**
 * Combines encrypted data, IV, and auth tag into a single buffer
 * @param {Object} encryptedData - Object containing encrypted, iv, and authTag
 * @returns {Buffer} Combined buffer
 */
function packEncryptedData({ encrypted, iv, authTag }) {
  // Format: [IV (16 bytes)][Auth Tag (16 bytes)][Encrypted Data]
  return Buffer.concat([iv, authTag, encrypted]);
}

/**
 * Extracts encrypted data, IV, and auth tag from a packed buffer
 * @param {Buffer} packed - The packed buffer
 * @returns {Object} Object containing encrypted, iv, and authTag
 */
function unpackEncryptedData(packed) {
  const iv = packed.slice(0, IV_LENGTH);
  const authTag = packed.slice(IV_LENGTH, IV_LENGTH + AUTH_TAG_LENGTH);
  const encrypted = packed.slice(IV_LENGTH + AUTH_TAG_LENGTH);
  
  return { encrypted, iv, authTag };
}

/**
 * Encrypts a file buffer and returns packed encrypted data
 * @param {Buffer} fileBuffer - The file data to encrypt
 * @returns {Buffer} Packed encrypted data
 */
function encryptFile(fileBuffer) {
  const encryptedData = encrypt(fileBuffer);
  return packEncryptedData(encryptedData);
}

/**
 * Decrypts a packed encrypted file buffer
 * @param {Buffer} packedBuffer - The packed encrypted data
 * @returns {Buffer} Decrypted file data
 */
function decryptFile(packedBuffer) {
  const { encrypted, iv, authTag } = unpackEncryptedData(packedBuffer);
  return decrypt(encrypted, iv, authTag);
}

module.exports = {
  encrypt,
  decrypt,
  encryptFile,
  decryptFile,
  packEncryptedData,
  unpackEncryptedData
};
