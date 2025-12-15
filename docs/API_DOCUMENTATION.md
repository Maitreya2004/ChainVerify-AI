# ChainVerify AI - API Documentation

## Base URLs

| Service | Base URL |
|---------|----------|
| Backend API | `http://localhost:5000/api` |
| AI Module | `http://localhost:5001/api` |

---

## Authentication

### Register User

```http
POST /auth/register
```

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "securePassword123",
  "role": "user",
  "organization": "Example University"
}
```

**Response (201):**
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "user": {
      "_id": "...",
      "name": "John Doe",
      "email": "john@example.com",
      "role": "user"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### Login

```http
POST /auth/login
```

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "securePassword123"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "user": { ... },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### Get Current User

```http
GET /auth/me
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "_id": "...",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "user"
  }
}
```

---

## Certificates

### Upload Certificate

```http
POST /certificates/upload
Authorization: Bearer <token>
Content-Type: multipart/form-data
```

**Form Data:**
- `certificate` (file): PDF, JPG, PNG (max 10MB)
- `holderName` (string): Certificate holder's name
- `holderEmail` (string, optional): Holder's email
- `certificateType` (string): degree, diploma, professional, course, achievement, other
- `title` (string, optional): Certificate title
- `description` (string, optional): Description

**Response (201):**
```json
{
  "success": true,
  "message": "Certificate uploaded and analyzed",
  "data": {
    "certificate": {
      "_id": "...",
      "hash": "0x...",
      "status": "pending",
      "aiAnalysis": {
        "isAuthentic": true,
        "confidence": 0.95,
        "analysisDetails": { ... }
      }
    },
    "aiAnalysis": { ... }
  }
}
```

### Submit to Blockchain

```http
POST /certificates/:id/submit
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "success": true,
  "message": "Certificate submitted to blockchain",
  "data": {
    "certificate": {
      "_id": "...",
      "status": "verified",
      "blockchain": {
        "transactionHash": "0x...",
        "blockNumber": 12345,
        "network": "localhost"
      }
    },
    "transactionHash": "0x..."
  }
}
```

### Get User's Certificates

```http
GET /certificates
Authorization: Bearer <token>
```

**Query Parameters:**
- `page` (number): Page number (default: 1)
- `limit` (number): Items per page (default: 10)
- `status` (string): Filter by status
- `type` (string): Filter by certificate type

**Response (200):**
```json
{
  "success": true,
  "data": {
    "certificates": [ ... ],
    "total": 25,
    "page": 1,
    "pages": 3
  }
}
```

### Get Certificate by ID

```http
GET /certificates/:id
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "_id": "...",
    "hash": "0x...",
    "holderName": "John Doe",
    "certificateType": "degree",
    "status": "verified",
    "issuer": { ... },
    "blockchain": { ... },
    "aiAnalysis": { ... }
  }
}
```

### Revoke Certificate

```http
POST /certificates/:id/revoke
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "reason": "Certificate issued in error"
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "Certificate revoked successfully"
}
```

---

## Verification

### Verify by File

```http
POST /verification/file
Content-Type: multipart/form-data
```

**Form Data:**
- `certificate` (file): Certificate to verify

**Response (200):**
```json
{
  "success": true,
  "data": {
    "verified": true,
    "hash": "0x...",
    "certificate": { ... },
    "blockchain": {
      "found": true,
      "issuer": "0x...",
      "timestamp": 1699999999,
      "revoked": false
    },
    "aiAnalysis": {
      "isAuthentic": true,
      "confidence": 0.95
    }
  }
}
```

### Verify by Hash

```http
POST /verification/hash
```

**Request Body:**
```json
{
  "hash": "0x..."
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "verified": true,
    "hash": "0x...",
    "certificate": { ... },
    "blockchain": { ... }
  }
}
```

### Verify by ID

```http
GET /verification/:certificateId
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "verified": true,
    "certificate": { ... },
    "blockchain": { ... }
  }
}
```

---

## AI Module API

### Analyze Certificate

```http
POST /analyze
Content-Type: multipart/form-data
```

**Form Data:**
- `file` (file): Certificate image

**Response (200):**
```json
{
  "success": true,
  "result": {
    "is_authentic": true,
    "confidence": 0.95,
    "analysis": {
      "ela_score": 0.92,
      "metadata_score": 0.97,
      "pattern_score": 0.95
    },
    "summary": "Document appears authentic with high confidence"
  }
}
```

### Extract Text (OCR)

```http
POST /ocr
Content-Type: multipart/form-data
```

**Form Data:**
- `file` (file): Certificate image

**Response (200):**
```json
{
  "success": true,
  "result": {
    "raw_text": "...",
    "structured_data": {
      "name": "John Doe",
      "institution": "Example University",
      "date": "2024-01-15",
      "certificate_number": "CRT-2024-001"
    }
  }
}
```

### Generate Hash

```http
POST /hash
Content-Type: multipart/form-data
```

**Form Data:**
- `file` (file): File to hash

**Response (200):**
```json
{
  "success": true,
  "result": {
    "sha256": "0x...",
    "md5": "...",
    "sha1": "..."
  }
}
```

### Compare Certificates

```http
POST /compare
Content-Type: multipart/form-data
```

**Form Data:**
- `file1` (file): First certificate
- `file2` (file): Second certificate

**Response (200):**
```json
{
  "success": true,
  "result": {
    "match": true,
    "similarity": 0.99,
    "hash_match": true
  }
}
```

### Health Check

```http
GET /health
```

**Response (200):**
```json
{
  "status": "healthy",
  "version": "1.0.0",
  "tesseract": true
}
```

---

## Error Responses

All API endpoints return errors in this format:

```json
{
  "success": false,
  "message": "Error message here",
  "error": "ERROR_CODE"
}
```

### Common HTTP Status Codes

| Status | Description |
|--------|-------------|
| 200 | Success |
| 201 | Created |
| 400 | Bad Request (validation error) |
| 401 | Unauthorized (missing/invalid token) |
| 403 | Forbidden (insufficient permissions) |
| 404 | Not Found |
| 429 | Too Many Requests (rate limited) |
| 500 | Internal Server Error |

---

## Rate Limiting

The API implements rate limiting:

- **Default**: 100 requests per 15 minutes per IP
- **Authentication**: 10 requests per minute (login/register)

When rate limited, you'll receive:

```json
{
  "success": false,
  "message": "Too many requests, please try again later"
}
```

---

## WebSocket Events (Future)

WebSocket support for real-time updates is planned for future releases.

---

## SDK Examples

### JavaScript/TypeScript

```javascript
import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:5000/api',
  headers: {
    'Authorization': `Bearer ${token}`
  }
});

// Upload certificate
const formData = new FormData();
formData.append('certificate', file);
formData.append('holderName', 'John Doe');

const response = await api.post('/certificates/upload', formData, {
  headers: { 'Content-Type': 'multipart/form-data' }
});
```

### Python

```python
import requests

API_URL = 'http://localhost:5000/api'
headers = {'Authorization': f'Bearer {token}'}

# Verify certificate
with open('certificate.pdf', 'rb') as f:
    response = requests.post(
        f'{API_URL}/verification/file',
        files={'certificate': f}
    )
    result = response.json()
```

### cURL

```bash
# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"john@example.com","password":"password123"}'

# Upload certificate
curl -X POST http://localhost:5000/api/certificates/upload \
  -H "Authorization: Bearer <token>" \
  -F "certificate=@certificate.pdf" \
  -F "holderName=John Doe"
```
