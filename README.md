# SaaS Onboarding Dashboard

A modern Single Page Application (SPA) designed for SaaS onboarding workflows. It integrates with Firebase for authentication and database management, demonstrating a clean, scalable frontend architecture.

## 🌟 Features

- **Modern UI/UX:** Built with Vite and Tailwind CSS for rapid styling and a responsive, polished user interface.
- **Firebase Integration:** Seamless integration with Firebase Authentication and Firestore NoSQL database.
- **Component-Driven Design:** Structured using modern frontend framework practices.
- **Optimized Build:** Configured with a multi-stage Docker build for serving static files efficiently via Nginx.

## 🛠️ Tech Stack

- **Framework:** Vite + React/Vue (Configured via `vite.config.js`)
- **Styling:** Tailwind CSS + PostCSS
- **Backend as a Service:** Firebase
- **Deployment:** Docker (Nginx Alpine)

## 🚀 Getting Started

1. Clone the repository.
2. Copy `.env.example` to `.env.local` and add your Firebase config.
3. Install dependencies and run locally:
   ```bash
   npm install
   npm run dev
   ```
4. Or run via Docker:
   ```bash
   docker build -t saas-dashboard .
   docker run -p 8080:80 saas-dashboard
   ```
