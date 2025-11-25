# API Documentation

## Base URL
```
http://localhost:3000/api
```

## Authentication

All protected endpoints require a JWT token in the Authorization header:
```
Authorization: Bearer <your-jwt-token>
```

---

## 📋 Authentication Endpoints

### 1. Register User

**Endpoint:** `POST /auth/register`

**Description:** Create a new user account

**Request Body:**
```json
{
  "username": "johndoe",
  "email": "john@example.com",
  "password": "SecurePassword123"
}
```

**Validation:**
- Username: 3-50 characters, alphanumeric, hyphens, underscores only
- Email: Valid email format
- Password: Minimum 8 characters, must contain uppercase, lowercase, and number

**Response (201 Created):**
```json
{
  "success": true,
  "message": "User registered successfully",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "username": "johndoe",
    "email": "john@example.com",
    "role": "user",
    "storageUsed": 0,
    "storageLimit": 5368709120
  }
}
```

---

### 2. Login

**Endpoint:** `POST /auth/login`

**Description:** Authenticate user and receive JWT token

**Rate Limit:** 5 attempts per 15 minutes

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "SecurePassword123"
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Login successful",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "username": "johndoe",
    "email": "john@example.com",
    "role": "user",
    "storageUsed": 1048576,
    "storageLimit": 5368709120
  }
}
```

**Error Response (423 Locked):**
```json
{
  "success": false,
  "message": "Account is temporarily locked due to multiple failed login attempts. Please try again later."
}
```

---

### 3. Get Profile

**Endpoint:** `GET /auth/profile`

**Description:** Get current user's profile information

**Authentication:** Required

**Response (200 OK):**
```json
{
  "success": true,
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "username": "johndoe",
    "email": "john@example.com",
    "role": "user",
    "storageUsed": 1048576,
    "storageLimit": 5368709120,
    "createdAt": "2025-04-15T10:30:00.000Z"
  }
}
```

---

### 4. Update Password

**Endpoint:** `PUT /auth/password`

**Description:** Change user password

**Authentication:** Required

**Rate Limit:** 3 attempts per hour

**Request Body:**
```json
{
  "currentPassword": "SecurePassword123",
  "newPassword": "NewSecurePassword456"
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Password updated successfully"
}
```

---

## 📁 File Management Endpoints

### 1. Upload File

**Endpoint:** `POST /files/upload`

**Description:** Upload and encrypt a file

**Authentication:** Required

**Rate Limit:** 50 uploads per 15 minutes

**Content-Type:** `multipart/form-data`

**Request:**
```
POST /files/upload
Authorization: Bearer <token>
Content-Type: multipart/form-data

file: <binary-file-data>
```

**cURL Example:**
```bash
curl -X POST http://localhost:3000/api/files/upload \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "file=@/path/to/file.pdf"
```

**Response (201 Created):**
```json
{
  "success": true,
  "message": "File uploaded successfully",
  "file": {
    "id": "507f1f77bcf86cd799439012",
    "filename": "document.pdf",
    "size": 1048576,
    "mimeType": "application/pdf",
    "uploadedAt": "2025-04-15T10:30:00.000Z"
  }
}
```

**Error Response (400 Bad Request):**
```json
{
  "success": false,
  "message": "Storage limit exceeded",
  "storageUsed": 5000000000,
  "storageLimit": 5368709120,
  "available": 368709120
}
```

---

### 2. List Files

**Endpoint:** `GET /files`

**Description:** Get paginated list of user's files

**Authentication:** Required

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 20)

**Example:**
```
GET /files?page=1&limit=20
Authorization: Bearer <token>
```

**Response (200 OK):**
```json
{
  "success": true,
  "files": [
    {
      "_id": "507f1f77bcf86cd799439012",
      "filename": "document.pdf",
      "originalName": "document.pdf",
      "size": 1048576,
      "mimeType": "application/pdf",
      "owner": "507f1f77bcf86cd799439011",
      "encrypted": true,
      "isPublic": false,
      "downloadCount": 3,
      "createdAt": "2025-04-15T10:30:00.000Z",
      "updatedAt": "2025-04-15T10:30:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 45,
    "pages": 3
  }
}
```

---

### 3. Get File Details

**Endpoint:** `GET /files/:fileId`

**Description:** Get detailed information about a specific file

**Authentication:** Required

**Response (200 OK):**
```json
{
  "success": true,
  "file": {
    "_id": "507f1f77bcf86cd799439012",
    "filename": "document.pdf",
    "originalName": "document.pdf",
    "size": 1048576,
    "mimeType": "application/pdf",
    "owner": "507f1f77bcf86cd799439011",
    "encrypted": true,
    "isPublic": false,
    "downloadCount": 3,
    "lastAccessed": "2025-04-15T12:00:00.000Z",
    "createdAt": "2025-04-15T10:30:00.000Z",
    "updatedAt": "2025-04-15T10:30:00.000Z"
  }
}
```

---

### 4. Download File

**Endpoint:** `GET /files/:fileId/download`

**Description:** Download and decrypt a file

**Authentication:** Required

**Rate Limit:** 100 downloads per 15 minutes

**Response (200 OK):**
```
Content-Type: application/pdf
Content-Disposition: attachment; filename="document.pdf"
Content-Length: 1048576

<binary-file-data>
```

**cURL Example:**
```bash
curl -X GET http://localhost:3000/api/files/507f1f77bcf86cd799439012/download \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -o downloaded-file.pdf
```

---

### 5. Delete File

**Endpoint:** `DELETE /files/:fileId`

**Description:** Permanently delete a file from S3 and database

**Authentication:** Required

**Response (200 OK):**
```json
{
  "success": true,
  "message": "File deleted successfully"
}
```

---

### 6. Create Share Link

**Endpoint:** `POST /files/:fileId/share`

**Description:** Generate a public share link for a file

**Authentication:** Required

**Request Body (Optional):**
```json
{
  "expiryDays": 7
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Share link created successfully",
  "shareLink": "http://localhost:3000/api/files/shared/a1b2c3d4e5f6...",
  "expiresAt": "2025-04-22T10:30:00.000Z"
}
```

---

### 7. Revoke Share Link

**Endpoint:** `DELETE /files/:fileId/share`

**Description:** Remove public share link for a file

**Authentication:** Required

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Share link revoked successfully"
}
```

---

### 8. Access Shared File

**Endpoint:** `GET /files/shared/:token`

**Description:** Download file via public share link (no authentication required)

**Rate Limit:** 100 downloads per 15 minutes

**Response (200 OK):**
```
Content-Type: application/pdf
Content-Disposition: attachment; filename="document.pdf"
Content-Length: 1048576

<binary-file-data>
```

**Error Response (410 Gone):**
```json
{
  "success": false,
  "message": "Share link has expired"
}
```

---

## 🔒 Security Headers

All responses include security headers via Helmet.js:
- `Strict-Transport-Security`
- `X-Content-Type-Options`
- `X-Frame-Options`
- `X-XSS-Protection`

---

## ⚠️ Error Codes

| Status Code | Description |
|-------------|-------------|
| 200 | Success |
| 201 | Created |
| 400 | Bad Request - Validation error |
| 401 | Unauthorized - Invalid/missing token |
| 403 | Forbidden - Insufficient permissions |
| 404 | Not Found - Resource doesn't exist |
| 410 | Gone - Resource expired |
| 423 | Locked - Account temporarily locked |
| 429 | Too Many Requests - Rate limit exceeded |
| 500 | Internal Server Error |

---

## 📊 Rate Limiting Headers

Rate limit information is included in response headers:

```
RateLimit-Limit: 100
RateLimit-Remaining: 95
RateLimit-Reset: 1682424600
```

---

## 🧪 Testing with Postman

1. Import the collection (create from these endpoints)
2. Set environment variable `BASE_URL` to `http://localhost:3000/api`
3. After login, save the token to environment variable `TOKEN`
4. Use `{{TOKEN}}` in Authorization headers

**Example Environment:**
```json
{
  "BASE_URL": "http://localhost:3000/api",
  "TOKEN": "your-jwt-token-here"
}
```

---

## 🔐 Security Notes

1. Always use HTTPS in production
2. Tokens expire after 7 days (configurable)
3. All files are encrypted with AES-256-GCM
4. Share links can have custom expiration times
5. Failed login attempts trigger account lockout
6. All endpoints are rate-limited

---

## 📝 Example Workflows

### Complete File Upload and Share Workflow

```bash
# 1. Register
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"john","email":"john@example.com","password":"Secure123"}'

# 2. Login (save the token)
TOKEN=$(curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"john@example.com","password":"Secure123"}' \
  | jq -r '.token')

# 3. Upload file
FILE_ID=$(curl -X POST http://localhost:3000/api/files/upload \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@document.pdf" \
  | jq -r '.file.id')

# 4. Create share link
curl -X POST http://localhost:3000/api/files/$FILE_ID/share \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"expiryDays":7}'

# 5. Download file
curl -X GET http://localhost:3000/api/files/$FILE_ID/download \
  -H "Authorization: Bearer $TOKEN" \
  -o downloaded.pdf
```
