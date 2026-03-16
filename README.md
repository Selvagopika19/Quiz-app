AI Quiz App

An interactive quiz application that generates multiple-choice questions dynamically using the Gemini AI API.
The app allows users to choose a topic and difficulty level, generate a quiz, answer questions, and review results.

Features

AI-generated quiz questions using Gemini

Topic-based quiz generation

Difficulty levels

Score tracking

Review answers after quiz

Fallback question generator if AI fails

Responsive UI

Tech Stack

Frontend

Next.js

Backend

Python

Django / Django REST Framework

AI Integration

Google Gemini API

Architecture Overview

The application follows a client-server architecture.

Frontend (React)
      │
      │ HTTP API Request
      ▼
Backend (Django REST API)
      │
      │ AI Prompt
      ▼
Gemini API
      │
      ▼
Generated Questions
      │
      ▼
Backend Processes JSON
      │
      ▼
Frontend Displays Quiz

Flow:

User selects topic and difficulty.

Frontend sends request to backend.

Backend sends prompt to Gemini.

Gemini returns questions in JSON format.

Backend parses and returns quiz data.

Frontend renders quiz UI.

User answers questions and gets score.

Project Structure
quiz-app
│
├── backend
│   ├── quiz_api
│   ├── manage.py
│   ├── requirements.txt
│   └── .env
│
├── frontend
│   ├── src
│   ├── public
│   ├── package.json
│
└── README.md
Prerequisites

Install the following before running the project:

Node.js

Python 3.9+

pip

Git

Setup Instructions
1. Clone the repository
git clone https://github.com/YOUR_USERNAME/ai-quiz-app.git
cd ai-quiz-app
Backend Setup
2. Navigate to backend
cd backend
3. Create virtual environment

Windows:

python -m venv venv
venv\Scripts\activate

Mac/Linux:

python3 -m venv venv
source venv/bin/activate
4. Install dependencies
pip install -r requirements.txt
Configure Environment Variables

Create a .env file inside the backend folder.
GEMINI_API_KEY=your_gemini_api_key_here

Run Backend Server
python manage.py runserver

Backend runs at:

http://127.0.0.1:8000
Frontend Setup

Open a new terminal.

cd frontend

Install dependencies:

npm install

Start the frontend server:

npm start

Frontend runs at:

http://localhost:3000