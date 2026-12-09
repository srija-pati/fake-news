# 📰 Fake News Detector

### AI-Powered Multimodal Fake News Detection Platform

\<p align="center">   An intelligent misinformation detection platform that analyzes text, URLs, images, and documents using Artificial Intelligence and NVIDIA-hosted LLMs. \</p>

\<p align="center">   \<img src="[https://img.shields.io/badge/AI-NVIDIA-76B900?style=for-the-badge](https://img.shields.io/badge/AI-NVIDIA-76B900?style=for-the-badge)" />   \<img src="[https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge\&logo=react\&logoColor=black)" />   \<img src="[https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=white](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge\&logo=typescript\&logoColor=white)" />   \<img src="[https://img.shields.io/badge/Python-Utilities-3776AB?style=for-the-badge&logo=python&logoColor=white](https://img.shields.io/badge/Python-Utilities-3776AB?style=for-the-badge\&logo=python\&logoColor=white)" />   \<img src="[https://img.shields.io/badge/Database-SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white](https://img.shields.io/badge/Database-SQLite-003B57?style=for-the-badge\&logo=sqlite\&logoColor=white)" /> \</p>

---

## 📌 Overview

Fake News Detector is an AI-powered multimodal misinformation detection application designed to help users analyze the credibility of digital information.

The platform accepts multiple content formats, including text, website URLs, images, and documents, and uses AI-based analysis to identify potentially misleading or fabricated information.

Powered by NVIDIA-hosted Large Language Models (LLMs), the application combines natural language understanding, web content extraction, optical character recognition (OCR), and document processing to provide intelligent content analysis.

The goal is to make misinformation analysis more accessible through a unified, user-friendly platform.

## ✨ Key Features

### 📝 1. Text-Based Fake News Detection

- Analyze news headlines, articles, and user-submitted text.
- Examine contextual information and potentially misleading claims.
- Generate AI-powered assessments.
- Present understandable analysis results.

### 🌐 2. URL-Based News Analysis

- Submit news article URLs for analysis.
- Retrieve website content using web extraction utilities.
- Extract meaningful article information.
- Analyze retrieved content using AI models.

### 🖼️ 3. Image-Based Analysis

- Upload news-related images for analysis.
- Extract image text using OCR capabilities.
- Support visual content analysis through NVIDIA vision model integration.
- Identify potentially misleading contextual information.

### 📄 4. Document-Based Detection

- Upload supported documents for analysis.
- Extract text from PDF and DOCX files.
- Process document content for AI-powered evaluation.
- Generate structured analysis results.

### 🤖 5. NVIDIA AI Integration

- Integrate NVIDIA-hosted LLMs through API communication.
- Configure Llama 3.1 for text-based AI interactions.
- Configure Llama 3.2 Vision for supported visual analysis.
- Generate contextual AI responses.
- Support configurable AI model settings.

### 🔍 6. Web Search and Information Retrieval

- Integrate DuckDuckGo Search (DDGS).
- Retrieve relevant online information.
- Support research and contextual content analysis.

### 🔐 7. Authentication and Data Management

- User authentication and session management.
- SQLite-based persistent application storage.
- Drizzle ORM for database operations.
- Configurable administrative access.

### 📊 8. Modern User Interface

- Responsive web application interface.
- Dedicated workflows for different input formats.
- Structured AI analysis results.
- Interactive user experience.

## 🏗️ System Architecture

```text
                 USER
                   |
                   v
          FAKE NEWS DETECTOR
                   |
          +--------+--------+
          |        |        |
          v        v        v
        TEXT      URL     IMAGE
          |        |        |
          |        v        v
          |    Web Content  OCR /
          |    Extraction   Vision
          |        |        |
          +--------+--------+
                   |
                   v
            DOCUMENT PROCESSING
                   |
                   v
             NVIDIA AI API
                   |
           +-------+-------+
           |               |
           v               v
       Llama 3.1       Llama 3.2 Vision
           |               |
           +-------+-------+
                   |
                   v
           AI ANALYSIS ENGINE
                   |
                   v
           RESULTS & EXPLANATION
                   |
                   v
             USER DASHBOARD
```

## 🛠️ Technology Stack

| Category              | Technologies                             |
| --------------------- | ---------------------------------------- |
| Frontend              | React 19, TypeScript                     |
| Application Framework | TanStack Start                           |
| Build Tool            | Vite                                     |
| Styling               | Tailwind CSS                             |
| AI Provider           | NVIDIA API                               |
| Language Models       | Llama 3.1, Llama 3.2 Vision              |
| Backend               | TanStack Start server-side functionality |
| Database              | SQLite                                   |
| ORM                   | Drizzle ORM                              |
| Python Utilities      | Python                                   |
| Web Search            | DDGS                                     |
| OCR                   | EasyOCR                                  |
| PDF Processing        | PyMuPDF, pypdf                           |
| DOCX Processing       | python-docx                              |
| Web Extraction        | BeautifulSoup, Trafilatura               |
| Image Processing      | Pillow                                   |
| Version Control       | Git, GitHub                              |

## ⚙️ Installation and Setup

### Prerequisites

- Node.js
- npm
- Python 3
- Git
- NVIDIA API key

### Step 1: Clone the Repository

```bash
git clone https://github.com/patisrija/fake-news.git
```

### Step 2: Navigate to the Project

```bash
cd fake-news
```

### Step 3: Install Node Dependencies

```bash
npm install
```

### Step 4: Install Python Dependencies

```bash
pip install -r requirements.txt
```

### Step 5: Configure Environment Variables

Create a `.env` file using the provided example.

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Configure your NVIDIA API credentials and application settings:

```env
AI_PROVIDER=nvidia

NVIDIA_API_KEY=your_nvidia_api_key

NVIDIA_BASE_URL=https://integrate.api.nvidia.com/v1

NVIDIA_MODEL=meta/llama-3.1-8b-instruct

NVIDIA_VISION_MODEL=meta/llama-3.2-11b-vision-instruct

SEARCH_PROVIDER=ddgs

PYTHON_BIN=python

DATABASE_URL=./data/app.db

SESSION_SECRET=your_secure_session_secret

APP_URL=http://localhost:5173

OCR_ENABLED=true

MAX_UPLOAD_SIZE_MB=10

REQUEST_TIMEOUT_SECONDS=20
```

Configure administrative credentials separately if required by your deployment.

**Security:** Never upload your actual `.env` file or NVIDIA API key to GitHub. Keep API credentials on the server and never expose them in browser-side code.

### Step 6: Start the Application

```bash
npm run dev
```

Open the local development URL displayed in your terminal.

### Step 7: Database Setup

Generate database migrations:

```bash
npm run db:generate
```

Run migrations:

```bash
npm run db:migrate
```

### Step 8: Build for Production

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
```

## 📂 Project Structure

```text
fake-news/
│
├── drizzle/                 # Database migrations
├── public/                  # Static assets
├── scripts/                 # Database scripts
├── src/                     # Main application source
│
├── .env.example             # Environment configuration template
├── .gitignore
├── package.json             # Node dependencies and scripts
├── package-lock.json
├── requirements.txt         # Python dependencies
├── drizzle.config.ts        # Database configuration
├── vite.config.ts           # Vite configuration
├── tsconfig.json             # TypeScript configuration
└── README.md                 # Project documentation
```

## 🎯 Project Objectives

- Develop a practical AI-powered misinformation detection application.
- Explore multimodal AI capabilities.
- Integrate NVIDIA-hosted LLMs into a full-stack application.
- Apply NLP and OCR techniques to information analysis.
- Build workflows for text, URL, image, and document processing.
- Provide accessible AI-assisted information verification.

## 🔮 Future Enhancements

- Integration with trusted fact-checking platforms.
- Advanced source credibility analysis.
- Multilingual misinformation detection.
- Explainable AI with evidence-based analysis.
- Browser extension for real-time news verification.
- Historical analysis and detection analytics.
- Advanced multimodal misinformation detection.

## ⚠️ Disclaimer

This project provides AI-assisted misinformation analysis and should not be considered an authoritative fact-checking system.

AI-generated assessments may contain inaccuracies or misunderstand context. Results should be independently verified using trusted sources before making decisions or sharing information.

## 👩‍💻 Author

**Pati Srija**

- GitHub: [@patisrija](https://github.com/patisrija)
- Portfolio: [Portfolio Website](https://patisrija.github.io/portfolio/)

---

\<p align="center">
&#x20; \<b>Built with Artificial Intelligence to promote responsible information consumption.\</b>
\</p>

\<p align="center">
&#x20; ⭐ If you find this project useful, consider starring the repository!
\</p>
