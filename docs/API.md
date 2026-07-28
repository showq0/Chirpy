# API Documentation

[http://localhost:8080](http://localhost:8080)


# Users

## Create User

### POST `/api/users`

Creates a new user.

Request:

```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

Response:

```json
{
  "id": "uuid",
  "email": "user@example.com",
  "createdAt": "date",
  "updatedAt": "date"
}
```

---

## Login

### POST `/api/login`

Authenticates a user.

Request:

```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

Response:

```json
{
  "id": "uuid",
  "email": "user@example.com",
  "isChirpyRed": false,
  "token": "jwt-token",
  "refreshToken": "refresh-token"
}
```

---

## Update User

### PUT `/api/users`

Requires authentication.

Headers:

```
Authorization: Bearer <token>
```

Request:

```json
{
  "email": "new@example.com",
  "password": "newpassword"
}
```

---

# Chirps

## Get Chirps

### GET `/api/chirps`

Returns all chirps.

### Query Parameters

| Parameter | Type   | Description             |
| --------- | ------ | ----------------------- |
| authorId  | UUID   | Filter chirps by author |
| sort      | string | Sort by creation date   |

Sort values:

* `asc` (default): oldest first
* `desc`: newest first

Examples:

```
GET /api/chirps
```

```
GET /api/chirps?authorId=user-id
```

```
GET /api/chirps?sort=desc
```

```
GET /api/chirps?authorId=user-id&sort=desc
```

---
## Create Chirp

### POST `/api/chirps`

Requires authentication.

Headers:

```
Authorization: Bearer <token>
```

Request:

```json
{
  "body": "Hello Chirpy!"
}
```

Rules:

* Maximum length: 140 characters
* Profane words are replaced with `****`

---

## Get Single Chirp

### GET `/api/chirps/:chirpId`

Returns a chirp by ID.

Example:

```
GET /api/chirps/uuid
```

---

## Delete Chirp

### DELETE `/api/chirps/:chirpId`

Requires authentication.

Headers:

```
Authorization: Bearer <token>
```

Response:

```
204 No Content
```

---

# Refresh Tokens

## Refresh Access Token

### POST `/api/refresh`

Headers:

```
Authorization: Bearer <refresh-token>
```

Response:

```json
{
  "token": "new-jwt-token"
}
```

---

## Revoke Refresh Token

### POST `/api/revoke`

Headers:

```
Authorization: Bearer <refresh-token>
```

Response:

```
204 No Content
```

---

# Chirpy Red Webhook

## Upgrade User

### POST `/api/polka/webhooks`

Used by Polka to upgrade users.

Headers:

```
Authorization: ApiKey <polka-key>
```

Request:

```json
{
  "event": "user.upgraded",
  "data": {
    "userId": "uuid"
  }
}
```

Response:

```
204 No Content
```

---

# Admin

## Metrics

### GET `/admin/metrics`

Returns server usage metrics.

---

## Reset

### POST `/admin/reset`

Resets application data.

Only available in development mode.

---

# Error Responses

All errors follow this format:

```json
{
  "error": "Error message"
}
```

Common status codes:

| Status | Meaning      |
| ------ | ------------ |
| 400    | Bad Request  |
| 401    | Unauthorized |
| 403    | Forbidden    |
| 404    | Not Found    |
| 500    | Server Error |

```

This separation matches common backend project practice: `README.md` helps someone start the project, while `docs/API.md` acts as the API reference.
```
