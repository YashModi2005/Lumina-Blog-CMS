# ✨ Lumina Blog CMS

A full-stack blog platform. Authors write posts, an admin approves them, and readers can like and comment.

Built with **Angular 21**, **Node.js / Express** and **MongoDB**.

![Admin dashboard](docs/admin-dashboard.png)

---

## 🔐 Demo Logins

Run `npm run seed` in the backend folder (step 2 below) to create these accounts on your own computer:

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@lumina.test` | `Admin@123` |
| **Author** | `asha@lumina.test` | `Author@123` |
| **Author** | `ravi@lumina.test` | `Author@123` |

Log in at http://localhost:4200/login. The admin finds everything under **Dashboard** in the top menu.

> These passwords are public, so the command only works with a MongoDB on your own computer.
> For a real website, create your own admin (see [Your own admin account](#your-own-admin-account)).

---

## 🚀 Installation

> [!TIP]
> New to programming? [HOW_TO_RUN_GUIDE.txt](HOW_TO_RUN_GUIDE.txt) explains every step from an empty laptop.

### 1. Install these first
- [Node.js](https://nodejs.org/) LTS (22.12 or newer)
- [MongoDB Community Server](https://www.mongodb.com/try/download/community), installed as a service

### 2. Start the backend
Windows Command Prompt:

```bat
git clone https://github.com/YashModi2005/Lumina-Blog-CMS.git
cd Lumina-Blog-CMS\blog-cms-backend\blog-cms-backend\blog-cms-backend
npm install
copy .env.example .env
npm run seed
npm start
```

On Mac or Linux, use `/` in the path and `cp` instead of `copy`.

You should see `Connected to MongoDB` and `Server running on http://localhost:3000`. Keep this window open.

### 3. Start the website
Open a **second** terminal in the project folder:

```bat
cd blog-cms\blog-cms\blog-cms
npm install
npm start
```

### 4. Open it
Go to http://localhost:4200 and log in with a demo account from the table above.

### Settings (`.env` in the backend folder)

| Name | Needed? | What it does |
| :--- | :--- | :--- |
| `MONGODB_URI` | Yes | Database address. The example value works with a local MongoDB. |
| `JWT_SECRET` | Recommended | Signs the logins. Without it, everyone must log in again after each server restart. `.env.example` shows how to make one. |
| `DEMO_MODE` | No | `true` runs the public demo, which deletes visitors' data once a day. Leave it out on your own computer. |
| `PORT` | No | Backend port. The website expects `3000`. |
| `CORS_ORIGIN` | No | Other websites that may call the backend. Default: `http://localhost:4200`. |

---

## 👥 What each role can do

| | Guest | Author | Admin |
| :--- | :---: | :---: | :---: |
| Read published posts, search, filter | ✅ | ✅ | ✅ |
| Like and comment | | ✅ | ✅ |
| Write posts and save drafts | | ✅ | ✅ |
| Edit and delete own posts | | ✅ | ✅ |
| Approve or reject posts | | | ✅ |
| See users and analytics | | | ✅ |

Anyone can become an author with **Get Started** on the website. A new or edited post waits for the admin before it is public.

## 💡 Smart features

These use simple word and length rules in the browser. They do not call an AI model.

- **Category suggestion:** picks a category from words in the title.
- **Summary:** shows the first three longer sentences of a post.
- **Tone and reading level:** counts positive and negative words, and the number of words.
- **Safety score:** helps the admin review pending posts, using length, warning words and very long words.

---

## 🌍 Put it online (free)

Online, the site runs in **demo mode**: sample data, and the demo logins shown on the login page.

### Vercel
1. On [vercel.com](https://vercel.com), sign in with GitHub, choose **Add New → Project** and import this repository. Leave all settings as they are ([`vercel.json`](vercel.json) has them) and click **Deploy**.
2. In the project, open **Storage** and create a **MongoDB Atlas** database: cluster **Free**, region **Mumbai**, plan **Free**. You do not need a MongoDB account. Connect it to this project, which adds `MONGODB_URI` for you.
3. Open **Deployments**, and in the **⋯** menu of the newest one choose **Redeploy**. The first visit creates the sample data.

### Render (without any outside database)
On [render.com](https://render.com), choose **New → Blueprint** and pick this repository ([`render.yaml`](render.yaml)). The free plan sleeps after 15 minutes without visitors.

### About demo mode
- Everything visitors add is deleted once a day.
- The admin login is public, so visitors' email addresses are hidden from it.
- It only uses a database called `lumina_demo`. Other databases at the same address are never touched.
- Every push to `main` updates the live site.

### A real blog that keeps its data
Set `DEMO_MODE` to `false` in Vercel or Render, make sure `MONGODB_URI` is set, and redeploy. Then create your own admin with `npm run create-admin` (see below), using the same `MONGODB_URI`.

---

## 🛠️ For developers

### Your own admin account
From the backend folder:

```bat
npm run create-admin -- you@example.com "your-password" "Your Name"
```

If the email already exists, that user becomes an admin and gets the new password.

### Main endpoints
Log in first, then send the token as `Authorization: Bearer <token>`.

| Method | Address | Who | What |
| :--- | :--- | :--- | :--- |
| POST | `/api/register` | Everyone | Create an author account |
| POST | `/api/login` | Everyone | Returns the login token |
| GET | `/blogs` | Everyone | Published posts (`page`, `limit`, `search`, `category`, `sortBy`) |
| GET | `/blogs/:id` | Everyone | One post. Unpublished posts: only the author and admins |
| POST | `/blogs` | Logged in | Create a post |
| PUT | `/blogs/:id` | Author, admin | Edit. An admin approves with `{ "status": "published" }` |
| DELETE | `/blogs/:id` | Author, admin | Delete |
| POST | `/blogs/:id/like` | Logged in | Like or unlike |
| GET, POST | `/comments/:blogId`, `/comments` | Everyone, logged in | Read, add comments |
| GET | `/api/users` | Admin | All users |
| GET | `/api/analytics/stats` | Admin | Dashboard numbers |

### Tests
- Backend: `npm test`. Needs MongoDB. It empties the databases `lumina_test`, `lumina_demo` and `a_real_blog` (a test name), and touches nothing else.
- Frontend: `npx ng test --watch=false`

### Folders
- `blog-cms-backend/blog-cms-backend/blog-cms-backend`: the server
- `blog-cms/blog-cms/blog-cms`: the Angular website

## ❓ Problems

| Message | What to do |
| :--- | :--- |
| `MONGODB_URI is not set` | Run `copy .env.example .env` in the backend folder. |
| `Could not start: connect ECONNREFUSED` | MongoDB is not running. Open Windows **Services** and start **MongoDB Server**. |
| `EADDRINUSE` (port 3000) | The backend is already running in another window. Close that one. |
| "Too many wrong passwords" | Wait 15 minutes, or restart the backend on your own computer. |
| Demo login says "Invalid credentials" | Run `npm run seed` again. It resets the demo passwords. |

---

Developed by **Yash Modi**
