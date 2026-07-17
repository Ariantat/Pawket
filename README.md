# 🐾 Pawcket - Pet Care Management App

A comprehensive mobile application for pet care management, built with React Native and Node.js.


## Getting Started

### Prerequisites

Before you begin, ensure you have the following installed on your system:

- **Node.js** 
- **npm** 
- **Expo CLI** 
- **Git** 

### For Mobile Development:
- **iOS**: Xcode (macOS only) or Expo Go app
- **Android**: Android Studio or Expo Go app

## Installation

### 1. Clone the Repository

```bash
git clone https://github.com/coniiiettn/prj-team04-Pawcket
```

### 2. Setup Frontend (React Native)

```bash
# Navigate to frontend directory
cd pawcket-frontend

# Install dependencies
npm install

# Start the development server
npx expo/npm start
# Press 'i' for iOS simulator
# Press 'a' for Android emulator
```

### 3. Setup Backend (Node.js)

```bash
# Navigate to backend directory
cd pawcket-backend

# Install dependencies
npm install

# Start the development server
npm run dev
```

### 4. Setup your `.env` file for backend
```
PORT=3000
MONGO_URI=

# Authentication
JWT_SECRET=supersecret_change_me
JWT_EXPIRES=7d

OPENAI_API_KEY=
OPENAI_MODEL=gpt-4-turbo

# Use your email and get App password from google to use email service
EMAIL_USER=
EMAIL_PASS=
```

The backend server will run on `http://localhost:3000`

## 🔗 API Integration

The frontend is fully integrated with the backend API for user authentication and management.

### Implemented Features

#### User Authentication
- **Registration**: `POST /api/auth/register`
  - Required: `email`, `password`, `name`
  - Optional: `phone`, `address`
- **Login**: `POST /api/auth/login`
  - Required: `email`, `password`
- **User Profile**: `GET /api/auth/me` (requires authentication)

#### Technical Implementation
- **API Service Layer**: Centralized HTTP request handling
- **Local Storage**: Secure token and user data persistence using AsyncStorage
- **Authentication Context**: Global user state management with auto-login
- **Error Handling**: Unified error handling for API responses

### Project Structure
```
pawcket-frontend/
├── services/
│   └── api.js                 # API service layer
├── utils/
│   └── storage.js            # Local storage utilities
├── contexts/
│   └── AuthContext.jsx      # Authentication state management
├── app/
│   ├── _layout.jsx          # Root layout with AuthProvider
│   ├── index.jsx            # Login screen
│   └── register.jsx         # Registration screen
```


## Technologies Used

### Frontend
- React Native with Expo
- React Navigation
- AsyncStorage for local data persistence
- Custom authentication context

### Backend
- Node.js with Express
- MongoDB with Mongoose
- JWT for authentication
- bcrypt for password hashing



