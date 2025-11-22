const express = require('express');
const path = require('path');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const multer = require('multer');
const fs = require('fs');
require('dotenv').config();

// Import database and routes
const { initializeDatabase } = require('./config/database');
const authRoutes = require('./routes/auth');
const mainRoutes = require('./routes/main');
const postRoutes = require('./routes/posts');
const { addUserToViews, authenticateToken } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 3001;

// Set EJS as the view engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Serve static files from public directory
app.use(express.static(path.join(__dirname, 'public'), {
    setHeaders: (res, path, stat) => {
        if (path.endsWith('.css')) {
            res.set('Content-Type', 'text/css');
        }
    }
}));

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, 'public', 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

// Multer configuration for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadsDir);
    },
    filename: (req, file, cb) => {
        // Create unique filename with timestamp
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB limit
    },
    fileFilter: (req, file, cb) => {
        // Accept only image files
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Only image files are allowed!'), false);
        }
    }
});

// Make upload middleware available to other routes
app.locals.upload = upload;

// Middleware to parse form data and cookies
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());

// Session configuration
app.use(session({
    secret: process.env.SESSION_SECRET || 'your-session-secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: process.env.NODE_ENV === 'production',
        maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
}));

// Add user info to all views
app.use(addUserToViews);

// Test route for debugging mock authentication
app.get('/test-mock', (req, res) => {
    const { mockUsers, mockLogin } = require('./config/mockAuth');
    
    // Test login functionality
    const testLogin1 = mockLogin('student@college.edu', 'student123');
    const testLogin2 = mockLogin('admin@college.edu', 'admin123');
    
    res.json({
        message: 'Mock authentication test',
        users: mockUsers.map(u => ({ id: u.id, name: u.name, email: u.email, role: u.role })),
        testResults: {
            studentLogin: testLogin1 ? 'SUCCESS' : 'FAILED',
            adminLogin: testLogin2 ? 'SUCCESS' : 'FAILED'
        }
    });
});

// Use routes
app.use('/password-reset', require('./routes/passwordReset')); // Password reset routes
app.use('/auth', authRoutes); // Authentication routes

// Backward compatibility routes for direct access
app.use('/', authRoutes); // Direct access to login/register without /auth prefix

// Test OTP page
app.get('/test-otp', (req, res) => {
    res.render('test-otp');
});

// Direct simple forgot password access - redirect to OTP system
app.get('/forgot-password', (req, res) => {
    res.redirect('/password-reset/forgot-password');
});
app.use('/', postRoutes); // Post management routes
app.use('/admin', require('./routes/admin')); // Admin panel routes
app.use('/events', require('./routes/events')); // Events routes
app.use('/resources', require('./routes/resources')); // Resources routes
app.use('/', mainRoutes);  // Main application routes

// Temporary test route for post creation (remove after testing)
app.post('/test-create-post', upload.single('postImage'), async (req, res) => {
    try {
        const { title, description, category } = req.body;
        console.log('🧪 Test post creation:', { title, description, category });
        
        if (!title || !description || !category) {
            return res.json({ 
                success: false, 
                error: 'Title, description, and category are required' 
            });
        }

        const { pool } = require('./config/database');
        
        // First ensure we have a test user
        let userId = 1;
        try {
            const [users] = await pool.execute('SELECT id FROM users WHERE id = 1');
            if (users.length === 0) {
                // Create a test user
                await pool.execute(
                    'INSERT INTO users (id, name, email, password, branch, year, role) VALUES (?, ?, ?, ?, ?, ?, ?)',
                    [1, 'Test User', 'test@test.com', 'hashedpassword', 'Computer Science', 3, 'student']
                );
                console.log('✅ Created test user with ID 1');
            }
        } catch (userError) {
            console.log('📝 Test user already exists or created');
        }

        let imageUrl = null;
        if (req.file) {
            imageUrl = `/uploads/${req.file.filename}`;
        }

        const [result] = await pool.execute(
            `INSERT INTO posts (user_id, title, description, category, priority, image_url) 
             VALUES (?, ?, ?, ?, ?, ?)`,
            [userId, title, description, category, 'medium', imageUrl]
        );

        console.log('✅ Test post created successfully:', result.insertId);
        res.json({ 
            success: true, 
            message: 'Test post created successfully!',
            postId: result.insertId 
        });
    } catch (error) {
        console.error('❌ Test post creation error:', error);
        res.json({ 
            success: false, 
            error: error.message 
        });
    }
});

// Temporary test login route (remove after testing)
app.post('/test-login', async (req, res) => {
    try {
        const jwt = require('jsonwebtoken');
        const bcrypt = require('bcrypt');
        const { pool } = require('./config/database');
        
        // First, ensure test user exists
        const [existingUsers] = await pool.execute('SELECT * FROM users WHERE email = ?', ['test@test.com']);
        
        let userId;
        if (existingUsers.length === 0) {
            // Create test user
            const hashedPassword = await bcrypt.hash('test123', 10);
            const [result] = await pool.execute(
                'INSERT INTO users (name, email, password, branch, year, role) VALUES (?, ?, ?, ?, ?, ?)',
                ['Test User', 'test@test.com', hashedPassword, 'Computer Science', 3, 'student']
            );
            userId = result.insertId;
            console.log('✅ Created test user with ID:', userId);
        } else {
            userId = existingUsers[0].id;
            console.log('✅ Using existing test user with ID:', userId);
        }
        
        // Create a test token
        const token = jwt.sign(
            { userId: userId, email: 'test@test.com', role: 'student' },
            process.env.JWT_SECRET || 'test-secret',
            { expiresIn: '24h' }
        );
        
        // Set cookie
        res.cookie('token', token, { 
            httpOnly: true, 
            maxAge: 24 * 60 * 60 * 1000, // 24 hours
            secure: false, // Set to true in production with HTTPS
            sameSite: 'lax'
        });
        
        console.log('🍪 Set authentication cookie for user:', userId);
        res.json({ success: true, message: 'Test login successful! You can now create posts.' });
    } catch (error) {
        console.error('❌ Test login error:', error);
        res.json({ success: false, error: error.message });
    }
});

// API endpoints for AJAX requests
app.post('/api/posts/upvote/:id', authenticateToken, async (req, res) => {
    try {
        const postId = req.params.id;
        const userId = req.user?.id;
        
        console.log(`📊 Upvote request for post ${postId} by user ${userId}`);
        
        if (!userId) {
            return res.status(401).json({ 
                success: false, 
                error: 'User not authenticated' 
            });
        }
        
        const { pool } = require('./config/database');
        
        // Check if user already voted on this post
        const [existingVote] = await pool.execute(
            'SELECT id FROM user_votes WHERE user_id = ? AND post_id = ?',
            [userId, postId]
        );
        
        if (existingVote.length > 0) {
            return res.json({ 
                success: false, 
                error: 'You have already voted on this post',
                alreadyVoted: true
            });
        }
        
        // Add vote to user_votes table (prevents duplicate votes)
        await pool.execute(
            'INSERT INTO user_votes (user_id, post_id) VALUES (?, ?)',
            [userId, postId]
        );
        
        // Increment vote count in posts table
        await pool.execute(
            'UPDATE posts SET votes = votes + 1 WHERE id = ?',
            [postId]
        );
        
        // Get updated vote count
        const [result] = await pool.execute(
            'SELECT votes FROM posts WHERE id = ?',
            [postId]
        );
        
        const newVoteCount = result[0]?.votes || 0;
        console.log(`✅ Post ${postId} now has ${newVoteCount} votes from user ${userId}`);
        
        res.json({ 
            success: true, 
            message: 'Upvote recorded successfully!',
            newVoteCount: newVoteCount
        });
    } catch (error) {
        console.error('❌ Error recording upvote:', error);
        res.status(500).json({ 
            success: false, 
            error: 'Failed to record upvote' 
        });
    }
});

// Add comment to post
app.post('/api/posts/comment/:id', async (req, res) => {
    try {
        const postId = req.params.id;
        const { commentText } = req.body;
        const userId = req.session.userId || 1; // Default to user 1 if not logged in
        
        if (!commentText || commentText.trim().length === 0) {
            return res.status(400).json({ success: false, message: 'Comment text is required' });
        }

        const { pool } = require('./config/database');
        
        // Insert the comment into the database
        const [result] = await pool.execute(
            'INSERT INTO comments (post_id, user_id, comment_text) VALUES (?, ?, ?)',
            [postId, userId, commentText.trim()]
        );

        // Get the user info for the response
        const [userResult] = await pool.execute(
            'SELECT name FROM users WHERE id = ?',
            [userId]
        );

        const userName = userResult.length > 0 ? userResult[0].name : 'Anonymous Student';

        res.json({
            success: true,
            message: 'Comment added successfully',
            comment: {
                id: result.insertId,
                post_id: postId,
                user_id: userId,
                user_name: userName,
                comment_text: commentText.trim(),
                created_at: new Date().toISOString(),
                is_own_comment: true,
                display_name: 'You'
            }
        });
    } catch (error) {
        console.error('Error adding comment:', error);
        res.status(500).json({ success: false, message: 'Failed to add comment' });
    }
});

// Get comments for a post
app.get('/api/posts/comments/:id', async (req, res) => {
    try {
        const postId = req.params.id;
        const currentUserId = req.session.userId; // Current logged in user
        const { pool } = require('./config/database');
        
        // Get comments with user names and ownership info
        const [comments] = await pool.execute(`
            SELECT c.id, c.post_id, c.user_id, c.comment_text, c.created_at,
                   u.name as user_name, u.role as user_role
            FROM comments c
            JOIN users u ON c.user_id = u.id
            WHERE c.post_id = ? AND c.is_active = TRUE
            ORDER BY c.created_at ASC
        `, [postId]);

        // Add ownership and permission info to each comment
        const commentsWithPermissions = comments.map(comment => {
            const isOwn = comment.user_id === currentUserId;
            
            return {
                ...comment,
                is_own_comment: isOwn,
                display_name: isOwn ? 'You' : 'Anonymous Student'
            };
        });

        res.json({
            success: true,
            comments: commentsWithPermissions,
            current_user_id: currentUserId
        });
    } catch (error) {
        console.error('Error fetching comments:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch comments' });
    }
});

// Delete comment
app.delete('/api/comments/:id', async (req, res) => {
    try {
        const commentId = req.params.id;
        const currentUserId = req.session.userId;
        
        if (!currentUserId) {
            return res.status(401).json({ success: false, message: 'Not authenticated' });
        }

        const { pool } = require('./config/database');
        
        // Get comment info and check permissions
        const [commentResult] = await pool.execute(
            'SELECT c.user_id, u.role FROM comments c JOIN users u ON c.user_id = u.id WHERE c.id = ? AND c.is_active = TRUE',
            [commentId]
        );

        if (commentResult.length === 0) {
            return res.status(404).json({ success: false, message: 'Comment not found' });
        }

        const comment = commentResult[0];
        
        // Get current user role
        const [userResult] = await pool.execute(
            'SELECT role FROM users WHERE id = ?',
            [currentUserId]
        );

        if (userResult.length === 0) {
            return res.status(401).json({ success: false, message: 'User not found' });
        }

        const currentUserRole = userResult[0].role;
        
        // Check permissions: either comment owner or admin
        if (comment.user_id !== currentUserId && currentUserRole !== 'admin') {
            return res.status(403).json({ success: false, message: 'Not authorized to delete this comment' });
        }

        // Soft delete the comment
        await pool.execute(
            'UPDATE comments SET is_active = FALSE WHERE id = ?',
            [commentId]
        );

        res.json({
            success: true,
            message: 'Comment deleted successfully'
        });
        
    } catch (error) {
        console.error('Error deleting comment:', error);
        res.status(500).json({ success: false, message: 'Failed to delete comment' });
    }
});

app.post('/api/resources/download/:id', (req, res) => {
    console.log(`Download request for resource ${req.params.id}`);
    res.json({ success: true, message: 'Download started' });
});

app.post('/api/meetings/join/:id', (req, res) => {
    console.log(`Join meeting request for ${req.params.id}`);
    res.json({ success: true, message: 'Joined meeting' });
});

// 404 handler
app.use((req, res) => {
    res.status(404).send(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>404 - Page Not Found | Pulse Student</title>
            <link rel="stylesheet" href="/css/index.css">
        </head>
        <body>
            <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; text-align: center; padding: 2rem;">
                <h1 style="font-size: 4rem; color: var(--accent-color); margin-bottom: 1rem;">404</h1>
                <h2 style="color: var(--text-primary); margin-bottom: 1rem;">Page Not Found</h2>
                <p style="color: var(--text-secondary); margin-bottom: 2rem;">The page you're looking for doesn't exist.</p>
                <a href="/" style="background: var(--accent-color); color: white; padding: 0.75rem 1.5rem; border-radius: 0.5rem; text-decoration: none; font-weight: 500;">
                    Go Back Home
                </a>
            </div>
        </body>
        </html>
    `);
});

// Error handler
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).send(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>500 - Server Error | Pulse Student</title>
            <link rel="stylesheet" href="/css/index.css">
        </head>
        <body>
            <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; text-align: center; padding: 2rem;">
                <h1 style="font-size: 4rem; color: var(--error-color); margin-bottom: 1rem;">500</h1>
                <h2 style="color: var(--text-primary); margin-bottom: 1rem;">Server Error</h2>
                <p style="color: var(--text-secondary); margin-bottom: 2rem;">Something went wrong on our end.</p>
                <a href="/" style="background: var(--accent-color); color: white; padding: 0.75rem 1.5rem; border-radius: 0.5rem; text-decoration: none; font-weight: 500;">
                    Go Back Home
                </a>
            </div>
        </body>
        </html>
    `);
});

// Initialize database and start server
async function startServer() {
    try {
        // Try to initialize database
        console.log('🔍 Attempting to connect to database...');
        const dbInitialized = await initializeDatabase();
        
        if (!dbInitialized) {
            console.warn('⚠️  Database connection failed. Server will start without database functionality.');
            console.warn('💡 To enable database features:');
            console.warn('   1. Install MySQL/MariaDB on your system');
            console.warn('   2. Update .env file with correct database credentials');
            console.warn('   3. Restart the server');
        }
        
        // Start server
        app.listen(PORT, () => {
    console.log('\n🚀 Pulse Student Server Started!');
    console.log('=====================================');
    console.log(`📱 Server running on: http://localhost:${PORT}`);
    console.log('📄 Available pages:');
    console.log('   • Home: http://localhost:' + PORT + '/');
    console.log('   • Events: http://localhost:' + PORT + '/events');
    console.log('   • Resources: http://localhost:' + PORT + '/resources');
    console.log('   • Meet: http://localhost:' + PORT + '/meet');
    console.log('   • Login: http://localhost:' + PORT + '/login');
    console.log('   • Register: http://localhost:' + PORT + '/register');
    console.log('   • Admin Login: http://localhost:' + PORT + '/admin-login');
    console.log('   • Admin Panel: http://localhost:' + PORT + '/admin');
    console.log('   • About: http://localhost:' + PORT + '/about');
    console.log('=====================================');
    console.log('💡 Press Ctrl+C to stop the server');
    console.log('🔄 Use "npm run dev" for auto-restart during development\n');
        });
    } catch (error) {
        console.error('❌ Server startup failed:', error);
        process.exit(1);
    }
}

// Start the server
startServer();