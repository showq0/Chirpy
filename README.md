# Chirpy API

Chirpy is a REST API for a Twitter-like application where users can create, manage, and share short messages called **chirps**.

The project demonstrates building a backend service using modern technologies including authentication, database persistence, REST API design, and webhook integration.

## Features

- User registration and authentication
- JWT access token authentication
- Refresh token support
- User profile updates
- Create, retrieve, filter, sort, and delete chirps
- Profanity filtering
- Chirpy Red user upgrades through webhooks
- PostgreSQL database with Drizzle ORM

## Tech Stack

- Node.js
- Express.js
- TypeScript
- PostgreSQL
- Drizzle ORM
- JWT

---

# Installation

## Requirements

Make sure you have:

- Node.js
- PostgreSQL
- npm

---

## Clone the repository

```bash
git clone <repository-url>
cd chirpy
Install dependencies
npm install
```
## Environment Variables

Create a .env file look like .envexample

## Database Setup
Run migrations:
```
npm run migrate
```
Run the Server
## Development mode:
```
npm run dev
```
The API will run on:
http://localhost:8080

## API Documentation

The complete API reference, including available endpoints, HTTP methods, request/response formats, authentication requirements, and examples can be found here:

[API Documentation](docs/API.md)
