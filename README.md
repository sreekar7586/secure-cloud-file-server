# Secure Cloud File Server

A secure cloud-hosted file management backend with advanced encryption, AWS S3 storage, and comprehensive security features.

## 🔐 Key Features

- **AES-256-GCM Encryption**: All files are encrypted before storage using industry-standard AES-256-GCM encryption
- **TLS/HTTPS Support**: Secure data transmission with HTTPS
- **AWS S3 Integration**: Scalable and redundant cloud storage
- **JWT Authentication**: Secure user authentication with JSON Web Tokens
- **Rate Limiting**: Protection against brute force and DDoS attacks
- **Input Sanitization**: XSS and injection attack prevention
- **File Sharing**: Generate secure share links with optional expiration
- **Storage Management**: Per-user storage quotas and tracking

## 🏗️ Architecture

```
├── src/
│   ├── config/          # Configuration files
│   ├── controllers/     # Request handlers
│   ├── middleware/      # Authentication, validation, rate limiting
│   ├── models/          # Database models
│   ├── routes/          # API routes
│   ├── services/        # AWS S3 service
│   ├── utils/           # Encryption utilities
│   └── server.js        # Application entry point
├── .env.example         # Environment variables template
├── .gitignore
├── package.json
└── README.md
```

## 📋 Prerequisites

- Node.js (v18 or higher)
- MongoDB (v6 or higher)
- AWS Account with S3 bucket configured
- npm or yarn

## 🚀 Installation

### 1. Clone the repository

```bash
git clone <repository-url>
cd secure-cloud-file-server
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Copy `.env.example` to `.env` and update the values:

```bash
cp .env.example .env
```

**Required Configuration:**

```env
# Server
PORT=3000
NODE_ENV=development

# Database
MONGODB_URI=mongodb://localhost:27017/secure-file-server

# JWT Secret (generate a secure random string)
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRE=7d

# AWS S3 Configuration
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your-aws-access-key-id
AWS_SECRET_ACCESS_KEY=your-aws-secret-access-key
S3_BUCKET_NAME=your-s3-bucket-name

# Encryption Key (must be 64 hex characters = 32 bytes)
# Generate with: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
ENCRYPTION_KEY=your-32-byte-hex-encryption-key-64-chars-long-change-this

# File Upload Limits
MAX_FILE_SIZE=104857600  # 100MB in bytes
```

### 4. Generate Encryption Key

Generate a secure 32-byte encryption key:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Copy the output to `ENCRYPTION_KEY` in your `.env` file.

### 5. Configure AWS S3

1. Create an S3 bucket in your AWS account
2. Configure bucket permissions (private bucket recommended)
3. Create IAM user with S3 access
4. Add credentials to `.env` file

**Recommended S3 Bucket Policy:**

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "AWS": "arn:aws:iam::YOUR-ACCOUNT-ID:user/YOUR-IAM-USER"
      },
      "Action": [
        "s3:PutObject",
        "s3:GetObject",
        "s3:DeleteObject",
        "s3:HeadObject"
      ],
      "Resource": "arn:aws:s3:::your-bucket-name/*"
    }
  ]
}
```

### 6. Start the server

**Development:**
```bash
npm run dev
```

**Production:**
```bash
npm start
```

## 📡 API Endpoints

### Authentication

#### Register User
```http
POST /api/auth/register
Content-Type: application/json

{
  "username": "johndoe",
  "email": "john@example.com",
  "password": "SecurePassword123"
}
```

#### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "SecurePassword123"
}
```

#### Get Profile
```http
GET /api/auth/profile
Authorization: Bearer <token>
```

#### Update Password
```http
PUT /api/auth/password
Authorization: Bearer <token>
Content-Type: application/json

{
  "currentPassword": "SecurePassword123",
  "newPassword": "NewSecurePassword456"
}
```

### File Management

#### Upload File
```http
POST /api/files/upload
Authorization: Bearer <token>
Content-Type: multipart/form-data

file: <binary-file-data>
```

#### List Files
```http
GET /api/files?page=1&limit=20
Authorization: Bearer <token>
```

#### Get File Details
```http
GET /api/files/:fileId
Authorization: Bearer <token>
```

#### Download File
```http
GET /api/files/:fileId/download
Authorization: Bearer <token>
```

#### Delete File
```http
DELETE /api/files/:fileId
Authorization: Bearer <token>
```

#### Create Share Link
```http
POST /api/files/:fileId/share
Authorization: Bearer <token>
Content-Type: application/json

{
  "expiryDays": 7  // optional
}
```

#### Revoke Share Link
```http
DELETE /api/files/:fileId/share
Authorization: Bearer <token>
```

#### Access Shared File
```http
GET /api/files/shared/:token
```

## 🔒 Security Features

### Encryption
- **Algorithm**: AES-256-GCM (Galois/Counter Mode)
- **Key Size**: 256 bits (32 bytes)
- **IV**: Randomly generated for each file (16 bytes)
- **Authentication Tag**: 16 bytes for data integrity verification

### Authentication
- JWT-based authentication
- Bcrypt password hashing (12 rounds)
- Account lockout after failed login attempts
- Password complexity requirements

### Rate Limiting
- General API: 100 requests per 15 minutes
- Login: 5 attempts per 15 minutes
- Upload: 50 uploads per 15 minutes
- Download: 100 downloads per 15 minutes
- Password changes: 3 attempts per hour

### Input Validation
- XSS protection
- SQL injection prevention
- Filename sanitization
- MIME type validation
- File size limits

## 🛡️ Security Best Practices

1. **Never commit `.env` file** - Contains sensitive credentials
2. **Use HTTPS in production** - Enable TLS/SSL certificates
3. **Rotate encryption keys** - Periodically update encryption keys
4. **Monitor AWS costs** - Set up billing alerts
5. **Regular backups** - Backup MongoDB and S3 data
6. **Update dependencies** - Keep packages up to date
7. **Use strong passwords** - Enforce password policies
8. **Enable MFA on AWS** - Protect AWS account

## 📊 Storage Management

- Default user storage limit: 5GB
- Storage tracking per user
- File size validation before upload
- Automatic storage updates on upload/delete

## 🧪 Testing

```bash
npm test
```

## 📝 Environment Variables Reference

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| PORT | Server port | No | 3000 |
| NODE_ENV | Environment (development/production) | No | development |
| MONGODB_URI | MongoDB connection string | Yes | - |
| JWT_SECRET | Secret for JWT signing | Yes | - |
| JWT_EXPIRE | JWT expiration time | No | 7d |
| AWS_REGION | AWS region | Yes | - |
| AWS_ACCESS_KEY_ID | AWS access key | Yes | - |
| AWS_SECRET_ACCESS_KEY | AWS secret key | Yes | - |
| S3_BUCKET_NAME | S3 bucket name | Yes | - |
| ENCRYPTION_KEY | 32-byte hex encryption key | Yes | - |
| MAX_FILE_SIZE | Max file size in bytes | No | 104857600 |

## 🚨 Error Handling

The API returns consistent error responses:

```json
{
  "success": false,
  "message": "Error description",
  "errors": []  // Optional validation errors
}
```

**Common HTTP Status Codes:**
- `200` - Success
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `410` - Gone (expired share link)
- `423` - Locked (account locked)
- `429` - Too Many Requests
- `500` - Internal Server Error

## 🔧 Troubleshooting

### MongoDB Connection Issues
```bash
# Check if MongoDB is running
mongod --version
# Start MongoDB service
# Windows: net start MongoDB
# Linux: sudo systemctl start mongod
```

### AWS S3 Access Denied
- Verify IAM permissions
- Check bucket policy
- Ensure credentials are correct
- Verify bucket region matches configuration

### Encryption Errors
- Ensure `ENCRYPTION_KEY` is exactly 64 hex characters
- Don't change the encryption key after files are uploaded
- Backup data before key rotation

## 📄 License

MIT

## 👥 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## 📞 Support

For issues and questions, please open an issue in the repository.

---

**⚠️ Important Security Note**: This is a production-ready template, but ensure you conduct a security audit before deploying to production environments. Always follow security best practices and keep dependencies updated.
