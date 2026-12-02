# 🎓 Quizwise

> An intelligent, AI-powered quiz generation and practice platform built with Next.js, Supabase, and Google GenKit.

[![Next.js](https://img.shields.io/badge/Next.js-14+-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5+-blue?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-green?style=flat-square&logo=supabase)](https://supabase.com/)
[![GenKit](https://img.shields.io/badge/GenKit-Google%20AI-orange?style=flat-square)](https://github.com/firebase/genkit)
[![License](https://img.shields.io/badge/License-MIT-yellow?style=flat-square)](LICENSE)

## 📋 Table of Contents

- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Prerequisites](#-prerequisites)
- [Installation](#-installation)
- [Configuration](#-configuration)
- [Running the Application](#-running-the-application)
- [Development Workflow](#-development-workflow)
- [API Routes](#-api-routes)
- [Database Schema](#-database-schema)
- [AI Flows](#-ai-flows)
- [Deployment](#-deployment)
- [Contributing](#-contributing)
- [Troubleshooting](#-troubleshooting)

## ✨ Features

### 🎯 Quiz Creation & Management
- **Create Custom Quizzes**: Build quizzes from scratch with custom questions and answers
- **Multiple Question Types**: Support for MCQ (single & multiple answer)
- **Question Import**: Import questions from external sources
- **Quiz Templates**: Pre-built templates for common topics
- **Rich Editor**: Format questions with text, markdown, and media support

### 🤖 AI-Powered Quiz Generation
- **Topic-Based Generation**: Generate quizzes from any topic with customizable difficulty levels
- **Prompt-Based Generation**: Create quizzes using detailed custom prompts
- **File Upload**: Extract questions from uploaded PDF, TXT, and DOCX files
- **Intelligent Extraction**: AI-powered question extraction and formatting
- **Auto-Formatting**: Automatic conversion of questions into proper quiz format

### 📊 Practice Mode
- **Practice Quizzes**: Generate on-the-fly quizzes for self-assessment
- **Multiple Input Methods**: Practice from topics, prompts, or files
- **Instant Feedback**: Immediate score and performance analytics
- **Question Shuffling**: Randomized questions and options to prevent memorization
- **Session Persistence**: Resume interrupted practice sessions

### 📈 Analytics & Progress Tracking
- **Performance Metrics**: Track quiz scores and improvement over time
- **Detailed Analytics**: View question-wise performance breakdown
- **Learning Insights**: Identify weak areas and strengths
- **Progress Dashboard**: Visual representation of learning journey
- **Historical Records**: Complete history of all attempted quizzes

### 👤 User Management
- **Email Authentication**: Secure email-based authentication via Supabase
- **User Profiles**: Customize user profiles and preferences
- **Session Management**: Persistent login sessions with secure cookies
- **Role-Based Access**: Admin and user roles for different access levels
- **Personal Dashboard**: Centralized hub for all user activities

### 🎨 User Experience
- **Responsive Design**: Fully responsive design for mobile, tablet, and desktop
- **Modern UI**: Beautiful, intuitive interface built with Shadcn/UI
- **Dark Mode Support**: Built-in dark mode for comfortable usage
- **Real-Time Updates**: Instant UI updates with server-side revalidation
- **Smooth Navigation**: Next.js App Router for fast, smooth navigation

---

## 🛠 Tech Stack

### Frontend
- **Framework**: [Next.js 14+](https://nextjs.org/) with App Router
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **UI Library**: [Shadcn/UI](https://ui.shadcn.com/) + [Tailwind CSS](https://tailwindcss.com/)
- **Form Handling**: [React Hook Form](https://react-hook-form.com/)
- **Validation**: [Zod](https://zod.dev/)
- **State Management**: React Hooks (useState, useEffect)
- **HTTP Client**: Native Fetch API

### Backend & Database
- **Backend**: Next.js Server Actions & API Routes
- **Database**: [Supabase PostgreSQL](https://supabase.com/)
- **Auth**: Supabase Auth (Email/Password)
- **ORM/Query**: Supabase JavaScript SDK

### AI & Machine Learning
- **AI Engine**: [Google GenKit](https://github.com/firebase/genkit)
- **AI Model**: [Gemini 2.5 Flash](https://ai.google.dev/)
- **Prompt Engineering**: Custom prompts for question generation & extraction
- **Schema Validation**: Zod schemas for AI output validation

### DevOps & Deployment
- **Hosting**: [Vercel](https://vercel.com/) (Primary) | [Firebase Hosting](https://firebase.google.com/docs/hosting) (Secondary)
- **Build Tool**: [Turbopack](https://turbo.build/pack) (Next.js default)
- **Package Manager**: npm
- **Version Control**: Git

---

## 📁 Project Structure

```
quizwise/
├── .github/
│   └── copilot-instructions.md          # AI Copilot guidance for development
├── src/
│   ├── app/                              # Next.js App Router
│   │   ├── auth/                         # Authentication pages & callbacks
│   │   │   ├── login/
│   │   │   ├── signup/
│   │   │   └── callback/
│   │   ├── dashboard/                    # Main dashboard page
│   │   │   └── actions.ts                # Server actions for dashboard
│   │   ├── practice/                     # Practice quiz routes
│   │   ├── create-quiz/                  # Quiz creation flow
│   │   ├── quiz/                         # Quiz taking & results
│   │   ├── api/                          # API routes
│   │   │   ├── practice/generate/        # Practice quiz generation
│   │   │   └── [other endpoints]/
│   │   ├── middleware.ts                 # Auth middleware
│   │   └── layout.tsx                    # Root layout
│   ├── components/
│   │   ├── create-quiz/                  # Quiz creation components
│   │   │   ├── step-2-define-quiz.tsx    # Quiz definition form
│   │   │   └── [other steps]/
│   │   ├── practice/                     # Practice mode components
│   │   │   ├── practice-generator.tsx    # Practice quiz generator
│   │   │   ├── practice-runner.tsx       # Quiz runner
│   │   │   └── practice-question.tsx     # Question display
│   │   ├── ui/                           # Shadcn/UI components
│   │   ├── auth/                         # Auth components
│   │   └── [shared components]/
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts                 # Browser Supabase client
│   │   │   ├── server.ts                 # Server Supabase client
│   │   │   └── middleware.ts             # Auth middleware
│   │   ├── types.ts                      # TypeScript type definitions
│   │   └── [utility functions]/
│   ├── ai/
│   │   ├── genkit.ts                     # GenKit configuration
│   │   └── flows/
│   │       ├── generate-quiz-questions.ts   # Question generation flow
│   │       ├── extract-questions-from-file.ts # File extraction flow
│   │       └── [other AI flows]/
│   └── styles/
│       └── [global styles]/
├── sql/
│   ├── schema.sql                        # Database schema definitions
│   └── migration.sql                     # Database migrations
├── public/                               # Static assets
├── .env.example                          # Environment variables template
├── package.json                          # Project dependencies
├── next.config.js                        # Next.js configuration
├── tsconfig.json                         # TypeScript configuration
├── tailwind.config.js                    # Tailwind CSS configuration
├── vercel.json                           # Vercel deployment config
└── README.md                             # This file
```

---

## 📋 Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js**: v18.17+ ([Download](https://nodejs.org/))
- **npm**: v9+ (comes with Node.js)
- **Git**: For version control ([Download](https://git-scm.com/))

### Required Accounts & Services

1. **Supabase Account** ([Sign Up](https://supabase.com/))
   - Create a new project
   - Get your `SUPABASE_URL` and `SUPABASE_ANON_KEY`

2. **Google Cloud Account** ([Sign Up](https://cloud.google.com/))
   - Create a project and enable Generative AI APIs
   - Generate service account credentials JSON

3. **Optional: Vercel Account** ([Sign Up](https://vercel.com/))
   - For easy deployment (connect GitHub repo)

---

## 🚀 Installation

### Step 1: Clone the Repository

```bash
git clone https://github.com/yourusername/quizwise.git
cd quizwise
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Set Up Environment Variables

Create a `.env.local` file in the root directory:

```bash
cp .env.example .env.local
```

Edit `.env.local` and add your credentials:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url_here
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key_here
NEXT_PUBLIC_SITE_URL=http://localhost:9002

# Google GenKit / AI
GOOGLE_GENKIT_MODEL=googleai/gemini-2.5-flash
# Place your Google credentials JSON content here or use a service account path
GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account-key.json

#E2E key
Generate with : node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
PRACTICE_TOKEN_SECRET= ...

# Optional
NODE_ENV=development
```

### Step 4: Set Up Database

1. Go to your Supabase project dashboard
2. Navigate to **SQL Editor**
3. Create a new query and paste the contents of `sql/supabase.sql`

---

## ⚙️ Configuration

### Google GenKit Setup

1. **Create Google Service Account**:
   - Go to [Google Cloud Console](https://console.cloud.google.com/)
   - Create a new project
   - Enable "Generative Language API"
   - Create a service account and download the JSON key

2. **Configure GenKit**:
   - Place the service account JSON in your project (or use environment variable)
   - Update `src/ai/genkit.ts` with your model preference if needed

### Supabase Configuration

1. **Enable Email Auth**:
   - Go to Authentication → Providers
   - Enable Email/Password provider
   - Configure email templates (optional)

2. **Configure CORS** (if needed):
   - Add your deployment domains to allowed origins

3. **Set Up Policies**:
   - Configure Row Level Security (RLS) for tables
   - Default policies should allow authenticated users

---

## 🎯 Running the Application

### Development Mode

#### Start the Next.js Dev Server (Port 9002)

```bash
npm run dev
```

The app will be available at: **http://localhost:9002**

#### Start GenKit Developer Environment (separate terminal)

For testing AI flows locally:

```bash
npm run genkit:dev
```

This opens the GenKit UI at **http://localhost:4000** for testing flows.

#### Watch Mode for AI Flows (alternative)

```bash
npm run genkit:watch
```

### Production Build

```bash
npm run build
npm run start
```

---

## 👷 Development Workflow

### Available Scripts

```bash
# Development
npm run dev              # Start Next.js dev server (port 9002)
npm run genkit:dev      # Start GenKit developer UI (port 4000)
npm run genkit:watch    # Watch GenKit flows for changes

# Production
npm run build            # Build for production
npm run start            # Start production server

# Code Quality
npm run lint             # Run ESLint
npm run typecheck        # Run TypeScript type checking
npm run lint:fix         # Fix linting issues automatically

# Database
npm run db:push         # Push schema to Supabase (if using Prisma)
```

### Code Style & Conventions

- **TypeScript**: Strict mode enabled
- **Formatting**: Prettier (auto-format on save recommended)
- **Linting**: ESLint with Next.js recommended rules
- **Components**: React functional components with hooks
- **Server Actions**: Marked with `'use server'` directive
- **Validation**: Zod schemas for all inputs

---

## 🔌 API Routes

### Practice Quiz Generation

**Endpoint**: `POST /api/practice/generate`

**Request Body**:
```json
{
  "method": "topic|prompt|file",
  "topicOrPrompt": "string",
  "numQuestions": 5,
  "difficulty": "easy|medium|hard",
  "questionType": "MCQ single|MCQ multiple",
  "fileDataUri": "data:mime/type;base64,..." (if method='file'),
  "fileType": "application/pdf|text/plain|..." (if method='file')
}
```

**Response**:
```json
{
  "quiz": [
    {
      "question": "string",
      "options": ["option1", "option2", "option3", "option4"],
      "correctAnswers": ["correct_answer"]
    }
  ],
  "token": "encrypted_token",
  "expiresAt": "2024-12-31T23:59:59Z"
}
```

---

## 🗄️ Database Schema

### Key Tables

#### `users`
```sql
- id (UUID, PK)
- email (VARCHAR, UNIQUE)
- full_name (VARCHAR)
- avatar_url (VARCHAR)
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)
```

#### `quizzes`
```sql
- id (UUID, PK)
- user_id (UUID, FK)
- title (VARCHAR)
- description (TEXT)
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)
```

#### `questions`
```sql
- id (UUID, PK)
- quiz_id (UUID, FK)
- question_text (TEXT)
- question_type (ENUM: 'MCQ single', 'MCQ multiple')
- options (JSONB)
- correct_answers (JSONB)
- difficulty (ENUM: 'easy', 'medium', 'hard')
- order (INTEGER)
```

#### `quiz_attempts`
```sql
- id (UUID, PK)
- user_id (UUID, FK)
- quiz_id (UUID, FK)
- score (DECIMAL)
- total_questions (INTEGER)
- started_at (TIMESTAMP)
- completed_at (TIMESTAMP)
```

#### `attempted_answers`
```sql
- id (UUID, PK)
- attempt_id (UUID, FK)
- question_id (UUID, FK)
- selected_answers (JSONB)
- is_correct (BOOLEAN)
```

---

## 🤖 AI Flows

### Generate Quiz Questions Flow

**File**: `src/ai/flows/generate-quiz-questions.ts`

**Purpose**: Generate quiz questions based on topic, prompt, or file content

**Input Schema**:
```typescript
{
  topic: string
  numQuestions: number
  difficulty: 'easy' | 'medium' | 'hard'
  questionType: 'MCQ single' | 'MCQ multiple'
  mode: 'topic' | 'prompt'
}
```

**Output Schema**:
```typescript
{
  questions: Array<{
    question: string
    options: string[] // Exactly 4 options
    correctAnswers: string[] // 1 for single, 1+ for multiple
    difficulty: 'easy' | 'medium' | 'hard'
  }>
}
```

### Extract Questions from File Flow

**File**: `src/ai/flows/extract-questions-from-file.ts`

**Purpose**: Extract questions from uploaded documents

**Input Schema**:
```typescript
{
  fileDataUri: string // data:mime/type;base64,...
  numQuestions?: number
}
```

**Output Schema**:
```typescript
{
  questions: Array<{
    question: string
    options: string[] // Exactly 4 options
    correctAnswers: string[]
  }>
}
```

---

## 🚀 Deployment

### Deploy to Vercel (Recommended)

1. **Push to GitHub**:
   ```bash
   git add .
   git commit -m "Initial commit"
   git push origin main
   ```

2. **Connect to Vercel**:
   - Go to [Vercel Dashboard](https://vercel.com/dashboard)
   - Click "New Project"
   - Select your GitHub repository
   - Configure environment variables (see `.env.example`)
   - Click "Deploy"

3. **Post-Deployment**:
   - Update `NEXT_PUBLIC_SITE_URL` in Vercel settings to your deployment URL
   - Update Supabase allowed redirects to include your Vercel URL

### Deploy to Firebase Hosting

1. **Install Firebase CLI**:
   ```bash
   npm install -g firebase-tools
   firebase login
   ```

2. **Initialize Firebase**:
   ```bash
   firebase init hosting
   ```

3. **Build & Deploy**:
   ```bash
   npm run build
   firebase deploy
   ```

---

## 🤝 Contributing

We welcome contributions! Here's how to get started:

1. **Fork the repository**
2. **Create a feature branch**: `git checkout -b feature/amazing-feature`
3. **Make your changes** and commit: `git commit -m 'Add amazing feature'`
4. **Push to branch**: `git push origin feature/amazing-feature`
5. **Open a Pull Request**

### Code Guidelines

- Follow the existing code style
- Write descriptive commit messages
- Update README if documentation changes
- Ensure `npm run typecheck` and `npm run lint` pass

---

## ❓ Troubleshooting

### Common Issues

#### Port 9002 Already in Use

```bash
# Kill process on port 9002
lsof -ti:9002 | xargs kill -9    # macOS/Linux
netstat -ano | findstr :9002      # Windows (then use taskkill)
```

#### Supabase Connection Error

- Verify `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are correct
- Check Supabase project is active
- Ensure database migrations have been applied

#### AI Flow Not Working

```bash
# Test flows in GenKit UI
npm run genkit:dev

# Check:
# 1. Google credentials are valid
# 2. Generative AI API is enabled
# 3. GenKit model is correctly configured in `src/ai/genkit.ts`
```

#### TypeScript Errors

```bash
npm run typecheck
# Fix any reported type issues
```

#### Database Migration Issues

- Check `sql/schema.sql` and `sql/migration.sql` are applied
- Verify table names match TypeScript types in `src/lib/types.ts`
- Check Row Level Security (RLS) policies if queries fail

### Getting Help

- 📖 Check [Next.js Docs](https://nextjs.org/docs)
- 📚 Read [Supabase Docs](https://supabase.com/docs)
- 🤖 Review [GenKit Docs](https://github.com/firebase/genkit/tree/main/docs)
- 🐛 Open an issue on GitHub

---

## 📝 Environment Variables Reference

```env
# Required: Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
NEXT_PUBLIC_SITE_URL=http://localhost:9002

# Required: Google GenKit / AI
GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account-key.json

# Optional
NODE_ENV=development
VERCEL_ENV=development
```

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 🎉 Acknowledgments

- Built with [Next.js](https://nextjs.org/)
- Authentication by [Supabase](https://supabase.com/)
- AI-powered by [Google Generative AI](https://ai.google.dev/)
- UI components from [Shadcn/UI](https://ui.shadcn.com/)
- Styling with [Tailwind CSS](https://tailwindcss.com/)

---

## 📧 Support

For support, email runekingrana@gmail.com or open an issue on GitHub.

---

**Made with ❤️ by the Quizwise Team**

Last Updated: December 2024

