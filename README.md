<<<<<<< HEAD
# Pulse Student 🎓

A comprehensive platform where students can post issues, share resources, see college events, and admins can manage everything.

## 📋 Project Overview

Pulse Student is designed to bridge the gap between students and administration, creating a transparent and collaborative environment for campus life improvement.

### 🌟 Key Features

#### 🔥 Student Issues (Main Feature)
- Students can post issues anonymously (parking problems, library issues, etc.)
- Community upvoting system to prioritize issues
- Issues with high votes get highlighted for admin attention
- LinkedIn-style posts with comments and timestamps
- Anonymous posting to protect student identity

#### 📅 Events Section
- Admins can create event posts (fests, workshops, deadlines)
- Students can view all campus events
- No upvoting/commenting - information only
- Clean, organized event display

#### 📚 Resource Sharing
- Students and admins can upload study materials
- Organized by branch and year
- Notes, practical files, assignments, projects
- Download tracking and ratings

#### 💻 Video Meet
- Admins can generate meetings for serious issues
- Built-in video conferencing (planned feature)
- Email notifications to registered students
- Meeting recordings and summaries

## 🎨 Design Features

### 🌓 Theme System
- **Dark Mode** (default)
- **Light Mode** toggle
- Consistent color scheme across all pages
- Smooth theme transitions

### 📱 Responsive Design
- Mobile-first approach
- Works on all screen sizes
- Touch-friendly interface

## 🚀 Current Implementation Status

### ✅ Frontend Complete (Step 1)
- [x] EJS templates with dummy data
- [x] Dark/Light theme system
- [x] Interactive JavaScript functionality
- [x] Responsive CSS design
- [x] Express server setup

### 🔄 Next Steps (Step 2 & 3)
- [ ] Backend API development
- [ ] MySQL database integration
- [ ] Authentication system
- [ ] Real-time features
- [ ] Video meeting integration

## 🛠️ Tech Stack

### Frontend
- **EJS** - Template engine
- **CSS3** - Styling with CSS custom properties
- **Vanilla JavaScript** - Interactive functionality
- **Font Awesome** - Icons

### Backend (Planned)
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MySQL** - Database
- **Socket.io** - Real-time communication

## 🏃‍♂️ Getting Started

### Prerequisites
- Node.js (v14 or higher)
- npm (Node Package Manager)

### Installation

1. **Clone the repository**
   ```bash
   cd Pulse_Student
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm start
   ```

4. **Open your browser**
   ```
   http://localhost:3000
   ```

### 🔧 Development Scripts

```bash
# Start the server
npm start

# Start with auto-restart (requires nodemon)
npm run dev
```

## 📁 Project Structure

```
Pulse_Student/
├── views/                  # EJS templates
│   ├── index.ejs          # Home page (issues feed)
│   ├── events.ejs         # Events page
│   ├── resources.ejs      # Resources page
│   ├── meet.ejs           # Video meetings page
│   ├── login.ejs          # Student login
│   ├── register.ejs       # Student registration
│   ├── admin-login.ejs    # Admin login
│   └── about.ejs          # About page
├── public/                # Static files
│   ├── css/               # Stylesheets
│   │   ├── index.css      # Home page styles
│   │   ├── events.css     # Events page styles
│   │   ├── resources.css  # Resources page styles
│   │   ├── meet.css       # Meet page styles
│   │   ├── auth.css       # Authentication pages
│   │   └── about.css      # About page styles
│   └── js/                # JavaScript files
│       ├── index.js       # Home page interactions
│       ├── events.js      # Events page interactions
│       ├── resources.js   # Resources page interactions
│       ├── meet.js        # Meet page interactions
│       ├── auth.js        # Authentication interactions
│       └── about.js       # About page interactions
├── server.js              # Express server
└── package.json           # Dependencies and scripts
```

## 🎯 Pages Overview

### 🏠 Home Page (`/`)
- **Feed of student issues** with dummy data
- **Left sidebar**: Student profile stats
- **Center**: Issue posts with upvote/comment functionality
- **Right sidebar**: Quick statistics
- **Interactive features**: Upvoting, commenting, theme toggle

### 📅 Events Page (`/events`)
- **Event cards** with different types (featured, workshop, deadline, seminar, sports, announcement)
- **Event details**: Date, time, location, description
- **Visual categories** with color coding
- **Responsive grid** layout

### 📚 Resources Page (`/resources`)
- **Resource cards** organized by branch/year/type
- **Filter system**: Branch, year, type filters
- **Download simulation** with progress indicators
- **Rating system** (visual only)

### 💻 Meet Page (`/meet`)
- **Live meetings** section
- **Upcoming meetings** with reminder functionality
- **Past meetings** with recording/summary access
- **Meeting guidelines** section

### 🔐 Authentication Pages
- **Login** (`/login`) - Student login with demo credentials
- **Register** (`/register`) - Student registration form
- **Admin Login** (`/admin-login`) - Admin authentication

### ℹ️ About Page (`/about`)
- **Hero section** with animated background
- **Features showcase** with icons and descriptions
- **Process timeline** showing how it works
- **Statistics** with animated counters
- **Contact information**

## 🎨 Design System

### 🎨 Color Scheme

#### Dark Theme (Default)
- **Primary Background**: `#121212`
- **Secondary Background**: `#1e1e1e`
- **Tertiary Background**: `#2d2d2d`
- **Primary Text**: `#ffffff`
- **Secondary Text**: `#b3b3b3`
- **Accent Color**: `#3b82f6`

#### Light Theme
- **Primary Background**: `#ffffff`
- **Secondary Background**: `#f8fafc`
- **Tertiary Background**: `#e2e8f0`
- **Primary Text**: `#1f2937`
- **Secondary Text**: `#4b5563`
- **Accent Color**: `#3b82f6`

### 🎭 Interactive Features

#### Theme Toggle
- Smooth transitions between themes
- Persistent theme preference
- Icon changes (moon/sun)

#### Post Interactions
- **Upvote animation** with count updates
- **Comment toggling** with smooth animations
- **Priority badges** that update based on votes

#### Form Validations
- **Real-time validation** with visual feedback
- **Password strength** indicator
- **Demo credentials** for easy testing

## 🧪 Demo Credentials

### Student Login
- **Email**: `student@college.edu`
- **Password**: `student123`

### Admin Login
- **Email**: `admin@college.edu`
- **Password**: `admin123`
- **Access Code**: `PULSE2025`

## 🚀 Upcoming Backend Features

### Database Schema (Planned)
```sql
-- Users table
CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    email VARCHAR(255) UNIQUE,
    password_hash VARCHAR(255),
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    student_id VARCHAR(50),
    branch ENUM('cse', 'ece', 'me', 'ce', 'eee'),
    year INT,
    phone VARCHAR(15),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Issues table
CREATE TABLE issues (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT,
    title VARCHAR(255),
    description TEXT,
    upvotes INT DEFAULT 0,
    status ENUM('open', 'in_progress', 'resolved'),
    priority ENUM('low', 'medium', 'high'),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Events table
CREATE TABLE events (
    id INT PRIMARY KEY AUTO_INCREMENT,
    admin_id INT,
    title VARCHAR(255),
    description TEXT,
    event_date DATETIME,
    location VARCHAR(255),
    event_type ENUM('featured', 'workshop', 'deadline', 'seminar', 'sports', 'announcement'),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Resources table
CREATE TABLE resources (
    id INT PRIMARY KEY AUTO_INCREMENT,
    uploader_id INT,
    title VARCHAR(255),
    description TEXT,
    file_path VARCHAR(500),
    file_size INT,
    branch ENUM('cse', 'ece', 'me', 'ce', 'eee'),
    year INT,
    resource_type ENUM('notes', 'practical', 'assignment', 'project'),
    downloads INT DEFAULT 0,
    rating DECIMAL(2,1) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (uploader_id) REFERENCES users(id)
);
```

### API Endpoints (Planned)
```javascript
// Authentication
POST /api/auth/register
POST /api/auth/login
POST /api/auth/logout

// Issues
GET /api/issues
POST /api/issues
PUT /api/issues/:id/upvote
POST /api/issues/:id/comments
GET /api/issues/:id/comments

// Events
GET /api/events
POST /api/events (admin only)
PUT /api/events/:id (admin only)
DELETE /api/events/:id (admin only)

// Resources
GET /api/resources
POST /api/resources/upload
GET /api/resources/:id/download
POST /api/resources/:id/rate

// Meetings
GET /api/meetings
POST /api/meetings (admin only)
POST /api/meetings/:id/join
```

## 🤝 Contributing

This project is currently in the frontend development phase. Once the backend development begins, contribution guidelines will be updated.

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- Font Awesome for the beautiful icons
- CSS Grid and Flexbox for responsive layouts
- Express.js community for excellent documentation

---

**Current Status**: Frontend Complete ✅ | Backend Development Next 🚧

**Live Demo**: http://localhost:3000 (after running `npm start`)

For any questions or suggestions, please feel free to reach out!
=======
# student_pulse
This is my final year project
>>>>>>> e0bbf6933893462e7b105c6cfe62f9a362f12d37
