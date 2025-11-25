# Setup Guide

## Quick Start

Follow these steps to get your Secure Cloud File Server up and running.

### Step 1: Install Dependencies

```bash
npm install
```

### Step 2: Set Up MongoDB

**Option A: Local MongoDB**

1. Install MongoDB Community Edition from [mongodb.com](https://www.mongodb.com/try/download/community)
2. Start MongoDB service:
   - Windows: `net start MongoDB`
   - macOS: `brew services start mongodb-community`
   - Linux: `sudo systemctl start mongod`

**Option B: MongoDB Atlas (Cloud)**

1. Create free account at [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas)
2. Create a new cluster
3. Get connection string and add to `.env`

### Step 3: Configure AWS S3

1. **Create AWS Account** (if you don't have one)
   - Go to [aws.amazon.com](https://aws.amazon.com)
   - Sign up for free tier

2. **Create S3 Bucket**
   ```bash
   # Using AWS CLI
   aws s3 mb s3://your-unique-bucket-name --region us-east-1
   ```
   
   Or use AWS Console:
   - Go to S3 service
   - Click "Create bucket"
   - Enter unique bucket name
   - Select region
   - Keep "Block all public access" enabled
   - Create bucket

3. **Create IAM User**
   - Go to IAM service
   - Click "Users" → "Add user"
   - Username: `file-server-user`
   - Access type: Programmatic access
   - Attach policy: `AmazonS3FullAccess` (or create custom policy)
   - Save Access Key ID and Secret Access Key

4. **Custom IAM Policy (Recommended)**
   ```json
   {
     "Version": "2012-10-17",
     "Statement": [
       {
         "Effect": "Allow",
         "Action": [
           "s3:PutObject",
           "s3:GetObject",
           "s3:DeleteObject",
           "s3:HeadObject"
         ],
         "Resource": "arn:aws:s3:::your-bucket-name/*"
       },
       {
         "Effect": "Allow",
         "Action": [
           "s3:ListBucket"
         ],
         "Resource": "arn:aws:s3:::your-bucket-name"
       }
     ]
   }
   ```

### Step 4: Configure Environment Variables

1. **Copy example file**
   ```bash
   cp .env.example .env
   ```

2. **Generate encryption key**
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

3. **Generate JWT secret**
   ```bash
   node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
   ```

4. **Edit `.env` file**
   ```env
   PORT=3000
   NODE_ENV=development

   MONGODB_URI=mongodb://localhost:27017/secure-file-server
   # OR for MongoDB Atlas:
   # MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/secure-file-server

   JWT_SECRET=<paste-generated-jwt-secret>
   JWT_EXPIRE=7d

   AWS_REGION=us-east-1
   AWS_ACCESS_KEY_ID=<your-aws-access-key>
   AWS_SECRET_ACCESS_KEY=<your-aws-secret-key>
   S3_BUCKET_NAME=<your-bucket-name>

   ENCRYPTION_KEY=<paste-generated-encryption-key>

   MAX_FILE_SIZE=104857600
   ```

### Step 5: Test Configuration

Create a test script to verify connections:

```bash
# Create test file
node -e "
const mongoose = require('mongoose');
const { S3Client, ListBucketsCommand } = require('@aws-sdk/client-s3');

// Test MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/test')
  .then(() => console.log('✅ MongoDB connected'))
  .catch(err => console.error('❌ MongoDB error:', err.message))
  .finally(() => mongoose.connection.close());

// Test S3
const s3 = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
  }
});

s3.send(new ListBucketsCommand({}))
  .then(() => console.log('✅ AWS S3 connected'))
  .catch(err => console.error('❌ AWS S3 error:', err.message));
"
```

### Step 6: Start the Server

**Development mode (with auto-reload):**
```bash
npm run dev
```

**Production mode:**
```bash
npm start
```

You should see:
```
✅ MongoDB connected successfully
🚀 Server running on port 3000
📝 Environment: development
🔒 Security features enabled: Helmet, CORS, XSS Protection, Rate Limiting
```

### Step 7: Test the API

1. **Health check**
   ```bash
   curl http://localhost:3000/health
   ```

2. **Register a user**
   ```bash
   curl -X POST http://localhost:3000/api/auth/register \
     -H "Content-Type: application/json" \
     -d '{
       "username": "testuser",
       "email": "test@example.com",
       "password": "Test1234"
     }'
   ```

3. **Login**
   ```bash
   curl -X POST http://localhost:3000/api/auth/login \
     -H "Content-Type: application/json" \
     -d '{
       "email": "test@example.com",
       "password": "Test1234"
     }'
   ```
   Save the token from response.

4. **Upload a file**
   ```bash
   curl -X POST http://localhost:3000/api/files/upload \
     -H "Authorization: Bearer YOUR_TOKEN_HERE" \
     -F "file=@/path/to/your/file.pdf"
   ```

## Troubleshooting

### MongoDB Connection Error

**Error:** `MongooseServerSelectionError: connect ECONNREFUSED`

**Solution:**
- Ensure MongoDB is running
- Check connection string in `.env`
- For MongoDB Atlas, whitelist your IP address

### AWS S3 Error

**Error:** `AccessDenied` or `InvalidAccessKeyId`

**Solution:**
- Verify AWS credentials in `.env`
- Check IAM user has S3 permissions
- Ensure bucket name is correct and exists

### Encryption Error

**Error:** `Encryption key must be 32 bytes`

**Solution:**
- Generate new key: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
- Ensure key is exactly 64 hex characters
- No spaces or extra characters

### Port Already in Use

**Error:** `EADDRINUSE: address already in use`

**Solution:**
- Change PORT in `.env` file
- Or kill process using port 3000:
  - Windows: `netstat -ano | findstr :3000` then `taskkill /PID <PID> /F`
  - Linux/Mac: `lsof -ti:3000 | xargs kill -9`

## Production Deployment

### Using PM2 (Process Manager)

```bash
# Install PM2
npm install -g pm2

# Start server
pm2 start src/server.js --name "file-server"

# View logs
pm2 logs file-server

# Monitor
pm2 monit

# Restart
pm2 restart file-server
```

### Using Docker

Create `Dockerfile`:
```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .

EXPOSE 3000

CMD ["node", "src/server.js"]
```

Build and run:
```bash
docker build -t secure-file-server .
docker run -p 3000:3000 --env-file .env secure-file-server
```

### Environment Variables for Production

```env
NODE_ENV=production
PORT=3000

# Use strong secrets
JWT_SECRET=<use-very-long-random-string>
ENCRYPTION_KEY=<use-crypto-random-32-bytes>

# Production database
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/production

# Production S3 bucket
S3_BUCKET_NAME=production-bucket-name
```

## Security Checklist

- [ ] Change all default secrets
- [ ] Use HTTPS/TLS certificates
- [ ] Enable MongoDB authentication
- [ ] Use IAM roles instead of access keys (on AWS EC2)
- [ ] Set up CORS properly
- [ ] Configure firewall rules
- [ ] Enable MongoDB encryption at rest
- [ ] Set up monitoring and alerts
- [ ] Regular security audits
- [ ] Keep dependencies updated

## Next Steps

1. Set up HTTPS with Let's Encrypt
2. Configure reverse proxy (Nginx)
3. Set up automated backups
4. Implement logging (Winston, Morgan)
5. Add monitoring (Prometheus, Grafana)
6. Set up CI/CD pipeline
7. Write automated tests

---

✅ Your Secure Cloud File Server is ready!
