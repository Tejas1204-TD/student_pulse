const express = require('express');
const router = express.Router();
const { authenticateToken, requireAdmin } = require('../middleware/auth');
const {
    getAdminDashboard,
    getAllUsers,
    getAllPosts,
    getFlaggedPosts,
    moderatePost,
    addAdminRemark
} = require('../controllers/adminController');

// All admin routes require authentication and admin role
router.use(authenticateToken);
router.use(requireAdmin);

// Admin Dashboard (Main)
router.get('/dashboard', getAdminDashboard);

// Users Management
router.get('/users', getAllUsers);

// Posts Management
router.get('/posts', getAllPosts);

// Flagged Posts
router.get('/flagged-posts', getFlaggedPosts);

// Moderate Post
router.put('/posts/:postId/moderate', moderatePost);
router.post('/posts/:postId/moderate', moderatePost);

// Add Admin Remark
router.post('/posts/:postId/remark', addAdminRemark);

// Delete Post with Remark
router.post('/posts/:postId/delete', moderatePost);

// Send Personal Message to Student
router.post('/send-message', async (req, res) => {
    try {
        const { userId, title, message } = req.body;
        const adminId = req.user.id;

        // Validate input
        if (!userId || !title || !message) {
            return res.status(400).json({
                success: false,
                message: 'User ID, title, and message are required'
            });
        }

        if (title.length > 100) {
            return res.status(400).json({
                success: false,
                message: 'Title cannot exceed 100 characters'
            });
        }

        if (message.length > 1000) {
            return res.status(400).json({
                success: false,
                message: 'Message cannot exceed 1000 characters'
            });
        }

        // Verify the user exists and is not an admin
        const { pool } = require('../config/database');
        const [userRows] = await pool.execute(
            'SELECT id, name, email, role FROM users WHERE id = ? AND role = "student"',
            [userId]
        );

        if (userRows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Student not found'
            });
        }

        const student = userRows[0];

        // Insert the personal message into notifications table
        await pool.execute(`
            INSERT INTO notifications (user_id, type, title, message, admin_id, created_at) 
            VALUES (?, 'personal_message', ?, ?, ?, NOW())
        `, [userId, title, message, adminId]);

        console.log(`📨 Personal message sent from admin ${req.user.email} to student ${student.email}`);
        console.log(`📝 Message title: ${title}`);

        res.json({
            success: true,
            message: `Message sent successfully to ${student.name}`
        });

    } catch (error) {
        console.error('❌ Error sending personal message:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to send message. Please try again.'
        });
    }
});

module.exports = router;