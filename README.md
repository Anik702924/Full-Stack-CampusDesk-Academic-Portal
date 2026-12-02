# 🎓 CampusDesk — Full-Stack Academic & College ERP Portal

**CampusDesk** is a modern, full-stack **MERN (MongoDB, Express.js, React, Node.js)** Academic Management & College ERP Portal tailored for **JIS College of Engineering, Kalyani**. It streamlines daily academic operations by uniting **Admin, Faculty, and Students** on a single centralized platform with Role-Based Access Control (RBAC).

---

## ✨ Key Features

### 🔐 Role-Based Authentication & Portals
* **Admin Portal:** Complete control over students, faculty, departments, courses, subjects, user accounts, and system-wide analytics.
* **Faculty Portal:** Dedicated workspace to mark daily student attendance, enter internal/semester exam marks, and monitor class performance.
* **Student Portal:** Personalized dashboard with time-based greetings, real-time attendance tracking, published marksheets, and PDF report downloads.

### 📊 Core Academic Modules
* **Automated Attendance Management:** Digital attendance logging with instant percentage calculation.
* **Marks & Automated Result Generation:** Automatic grade, percentage, and pass/fail calculation upon marks entry.
* **PDF Report Generation:** Downloadable academic reports and marksheets for students.
* **Dynamic Campus Dashboard:** Responsive UI featuring the JIS College of Engineering hero banner, live metric cards, and clean navigation.

---

## 🛠️ Tech Stack

| Layer | Technologies Used |
| :--- | :--- |
| **Frontend** | React, Tailwind CSS, React Router, Vite |
| **Backend** | Node.js, Express.js, RESTful APIs |
| **Database** | MongoDB, Mongoose ODM |
| **Security** | JWT (JSON Web Tokens), bcryptjs Password Hashing, RBAC Middleware |

---

## 📁 Project Structure

```text
Full-Stack-CampusDesk-Academic-Portal/
├── client/                 # React + Tailwind CSS Frontend
│   ├── public/             # Static assets (JIS College campus banner, icons)
│   └── src/                # Pages, components, context & API services
├── server/                 # Node.js + Express Backend
│   └── src/
│       ├── config/         # MongoDB connection setup
│       ├── middleware/     # JWT auth & role verification
│       ├── models/         # Mongoose schemas (User, Student, Faculty, Course, etc.)
│       ├── routes/         # REST API endpoints
│       └── scripts/        # Database seed scripts (Admin setup)
└── .gitignore              # Excludes node_modules, .env, and build artifacts
