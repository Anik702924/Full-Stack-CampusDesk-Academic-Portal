# 🎓 CampusDesk — Full-Stack Academic & College ERP Portal

**CampusDesk** is a modern, full-stack **MERN (MongoDB, Express.js, React, Node.js)** Academic Management & College ERP Portal built for **JIS College of Engineering, Kalyani**. It replaces scattered registers, manual Excel sheets, and offline paperwork with a single, fast, and secure web platform uniting **Administrators, Faculty, and Students**.

---

## 💡 Why CampusDesk? (Key User Benefits)

* **Zero Paperwork & Manual Errors:** Eliminates manual attendance registers and hand-calculated marksheets—grades, percentages, and pass/fail statuses are computed automatically the moment marks are submitted.
* **Instant 24/7 Student Access:** Students no longer need to wait in queues or check physical notice boards; they can log in anytime to view live attendance percentages, check published exam results, and download official PDF reports.
* **Time-Saving Workflow for Teachers:** Faculty members get a clean, clutter-free workspace to mark class attendance in seconds and enter internal/semester marks for their assigned subjects without spreadsheet hassles.
* **Centralized Control for College Admins:** Administrators can manage all students, faculty, departments, courses, and user credentials from one dashboard with real-time institutional analytics.
* **Strict Data Privacy & Role Security:** Role-Based Access Control (RBAC) ensures every user only sees and modifies what they are authorized to—students cannot alter records, and faculty only manage their assigned subjects.

---

## ✨ Core Features by Role

### 🛡️ Admin Portal
* Add, update, and manage **Students, Faculty, Departments, Courses, and Subjects**.
* Control role-based user accounts and monitor institution-wide attendance and academic metrics.

### 👨‍🏫 Faculty Portal
* Mark and update **daily student attendance** by course and subject.
* Enter and manage **internal and semester examination marks** with automatic grade and percentage calculation.

### 🎒 Student Portal
* Personalized dashboard featuring time-based greetings and the **JIS College of Engineering** campus banner.
* Track subject-wise **attendance percentages** in real time.
* View published **exam results** and generate/download **PDF academic reports**.

---

## 🛠️ Tech Stack

| Layer | Technologies Used |
| :--- | :--- |
| **Frontend** | React, Tailwind CSS, React Router, Vite |
| **Backend** | Node.js, Express.js, RESTful APIs |
| **Database** | MongoDB, Mongoose ODM |
| **Security & Auth** | JWT (JSON Web Tokens), bcryptjs Password Hashing, Role-Based Access Control (RBAC) |

---

## 📁 Project Structure

```text
Full-Stack-CampusDesk-Academic-Portal/
├── client/                 # React + Tailwind CSS Frontend
│   ├── public/             # Static assets (JIS College campus banner, icons)
│   └── src/                # Role-based pages, components, context & API services
├── server/                 # Node.js + Express Backend
│   └── src/
│       ├── config/         # MongoDB connection setup
│       ├── middleware/     # JWT authentication & role authorization
│       ├── models/         # Mongoose schemas (User, Student, Faculty, Course, etc.)
│       ├── routes/         # REST API endpoints
│       └── scripts/        # Database seed scripts (Admin setup)
└── .gitignore              # Excludes node_modules, .env, and build artifacts
