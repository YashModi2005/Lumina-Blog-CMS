# ✨ Lumina Blog CMS: AI-Powered Publishing 🚀

> [!TIP]
> **New to the project?** See the beginner-friendly [HOW_TO_RUN_GUIDE.txt](HOW_TO_RUN_GUIDE.txt) for step-by-step setup.

**Lumina** is a professional-grade Fullstack Blog Content Management System (CMS). It is designed to be highly scalable and features an "Invisible AI" architecture that assists users through non-chatbot neural capabilities.

---

## 🌟 Key "Neural Engine" Features

### 🧠 AI Smart Categorization
- Automatically classifies blog posts based on their titles.
- **Viva Logic**: Uses keyword extraction to reduce manual metadata tagging.

### 📜 AI Smart Summarizer
- A standalone, floating pill-button on the sidebar that generates real-time summaries.
- **Viva Logic**: Implements text segmentation and neural pulse animations for UX engagement.

### 🎭 Content Insights (NLP Analysis)
- **Sentiment Detection**: Identifies the "vibe" of the post (Positive/Informative/Critical).
- **Readability Level**: Analyzes linguistic complexity (Beginner/Intermediate/Advanced).

### 🛡️ AI-Assisted Governance (Admin Dashboard)
- **Neural Safety Scan**: Every pending blog is pre-scored by AI for quality.
- **Fast-Track Approvals**: Helps Admins manage high volumes of content by recommending actions based on AI Safety Scores.

---

## 🔐 Accounts

Anyone can register as an author on the website. Create the first admin from the backend folder:

```bash
npm run create-admin -- you@example.com "your-password" "Your Name"
```

---

## 🛠️ Technical Details (Backend)

### 📂 Database Structure (MongoDB)
- **Users**: Role-based access control (Admin/User).
- **Blogs**: Segregated collections for `published`, `pending`, `draft`, and `rejected` posts to ensure data integrity.
- **Comments**: High-performance interaction tracking.

### 🔗 Key Endpoints
- `POST /api/login`: Returns a login token. Send it as `Authorization: Bearer <token>`.
- `GET /blogs`: Public feed of published posts.
- `PUT /blogs/:id` with `{ "status": "published" }`: Approve a post (admin only).
- `GET /api/analytics/stats`: Dashboard numbers (admin only).

---

## 🚀 Installation & Setup

### 1. Prerequisites
- [Node.js](https://nodejs.org/) (LTS Version).
- [MongoDB](https://www.mongodb.com/) (Local or Atlas).

### 2. Backend Setup
```bash
cd blog-cms-backend/blog-cms-backend/blog-cms-backend
npm install
cp .env.example .env    # then fill in MONGODB_URI and JWT_SECRET (Windows CMD: copy .env.example .env)
npm start
```

### 3. Frontend Setup
```bash
cd blog-cms/blog-cms/blog-cms
npm install
npm start
```

---

## 📥 How to Run After Downloading from GitHub

If you have just cloned or downloaded this project, follow these steps to get it running:

1. **Extract/Open** the project folder.
2. **Setup Backend**:
   - Open a terminal in `blog-cms-backend/blog-cms-backend/blog-cms-backend`.
   - Run `npm install` to install dependencies.
   - Copy `.env.example` to `.env` and fill in `MONGODB_URI` and `JWT_SECRET`.
   - Run `npm start` to start the server.
   - Create your admin account (see **Accounts** above).
3. **Setup Frontend**:
   - Open a new terminal in `blog-cms/blog-cms/blog-cms`.
   - Run `npm install` to install dependencies.
   - Run `npm start` to launch the website.
4. **Access**: Open [http://localhost:4200](http://localhost:4200) in your browser.

---

## 🧪 Tests

- Backend: `npm test` (needs MongoDB; it uses and empties a separate database called `lumina_test`).
- Frontend: `npx ng test --watch=false`

---

## 💎 Project Philosophy
Lumina was built to prove that AI doesn't always need a "chat box." By integrating AI into the **workflow**, we've created a system that is faster, safer, and more intelligent than standard CMS platforms.

Developed with ❤️ by **[Your Name]**
