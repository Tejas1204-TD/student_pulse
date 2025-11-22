const express = require('express');
const router = express.Router();
const { authenticateToken, requireAdmin } = require('../middleware/auth');
const { getAllPosts } = require('../controllers/postController');
const { pool } = require('../config/database');

// Home/Dashboard route (protected)
router.get('/', authenticateToken, async (req, res) => {
    try {
        // Fetch real posts from database directly (with privacy protection)
        const [posts] = await pool.execute(`
            SELECT 
                p.*,
                COUNT(c.id) AS comment_count
            FROM posts p
            LEFT JOIN comments c ON p.id = c.post_id AND c.is_active = TRUE
            GROUP BY p.id
            ORDER BY p.created_at DESC
        `);

        console.log(`📊 Found ${posts.length} posts for main feed`);

        // Helper functions for formatting (same as postController)
        const getTimeAgo = (date) => {
            const now = new Date();
            const diffTime = Math.abs(now - new Date(date));
            const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
            const diffHours = Math.floor(diffTime / (1000 * 60 * 60));
            const diffMinutes = Math.floor(diffTime / (1000 * 60));
            
            if (diffDays > 0) {
                return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
            } else if (diffHours > 0) {
                return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
            } else if (diffMinutes > 0) {
                return `${diffMinutes} minute${diffMinutes > 1 ? 's' : ''} ago`;
            } else {
                return 'Just now';
            }
        };

        const getStatusColor = (status) => {
            switch (status) {
                case 'pending': return '#f59e0b'; // Yellow
                case 'in_progress': return '#3b82f6'; // Blue
                case 'resolved': return '#10b981'; // Green
                case 'rejected': return '#ef4444'; // Red
                default: return '#f59e0b';
            }
        };

        const getPriorityColor = (priority) => {
            switch (priority) {
                case 'high': return '#ef4444'; // Red
                case 'medium': return '#f59e0b'; // Yellow
                case 'low': return '#10b981'; // Green
                default: return '#f59e0b';
            }
        };

        // Get user statistics
        const userId = req.user.id;
        
        // Get user vote status for each post
        const postIds = posts.map(p => p.id);
        let userVotes = [];
        
        if (postIds.length > 0) {
            const placeholders = postIds.map(() => '?').join(',');
            const [userVoteResults] = await pool.execute(
                `SELECT post_id FROM user_votes WHERE user_id = ? AND post_id IN (${placeholders})`,
                [userId, ...postIds]
            );
            userVotes = userVoteResults.map(v => v.post_id);
        }

        // Format posts for display with proper status handling
        const formattedPosts = posts.map(post => ({
            ...post,
            status: post.status || 'pending', // Ensure status is never null
            timeAgo: getTimeAgo(post.created_at),
            statusColor: getStatusColor(post.status || 'pending'),
            priorityColor: getPriorityColor(post.priority),
            userHasVoted: userVotes.includes(post.id)
        }));
        
        // Get total posts by this user
        const [userPostsResult] = await pool.execute(
            'SELECT COUNT(*) as total_posts FROM posts WHERE user_id = ?',
            [userId]
        );
        
        // Get resolved posts by this user (where admin added remarks and marked resolved)
        const [resolvedPostsResult] = await pool.execute(
            'SELECT COUNT(*) as solved_posts FROM posts WHERE user_id = ? AND status = "resolved" AND admin_notes IS NOT NULL',
            [userId]
        );
        
        // Get total votes received on user's posts
        const [votesResult] = await pool.execute(
            'SELECT SUM(votes) as total_votes FROM posts WHERE user_id = ?',
            [userId]
        );
        
        // Calculate user statistics
        const userStats = {
            postsCreated: userPostsResult[0].total_posts || 0,
            issuesSolved: resolvedPostsResult[0].solved_posts || 0,
            contributions: (userPostsResult[0].total_posts || 0) + (votesResult[0].total_votes || 0)
        };
        
        // Get global system statistics
        const [totalActiveResult] = await pool.execute(
            'SELECT COUNT(*) as active_issues FROM posts WHERE status IN ("pending", "in_progress")'
        );
        
        const [totalResolvedResult] = await pool.execute(
            'SELECT COUNT(*) as resolved_issues FROM posts WHERE status = "resolved"'
        );
        
        const [highPriorityResult] = await pool.execute(
            'SELECT COUNT(*) as high_count FROM posts WHERE priority = "high" AND status != "resolved"'
        );
        
        const globalStats = {
            activeIssues: totalActiveResult[0].active_issues || 0,
            resolvedIssues: totalResolvedResult[0].resolved_issues || 0,
            highPriority: highPriorityResult[0].high_count || 0
        };
        
        // Check for success/error messages in query params
        const successMessage = req.query.success || null;
        const errorMessage = req.query.error || null;
        
        res.render('index', {
            title: 'Pulse Student - Dashboard',
            page: 'home',
            posts: formattedPosts,
            userStats: userStats,
            globalStats: globalStats,
            success: successMessage,
            error: errorMessage
        });
    } catch (error) {
        console.error('❌ Error loading dashboard:', error);
        res.render('index', {
            title: 'Pulse Student - Dashboard',
            page: 'home',
            posts: [],
            userStats: {
                postsCreated: 0,
                issuesSolved: 0,
                contributions: 0
            },
            globalStats: {
                activeIssues: 0,
                resolvedIssues: 0,
                highPriority: 0
            },
            success: null,
            error: 'Failed to load posts. Please try again.'
        });
    }
});

// Events page (protected)
router.get('/events', authenticateToken, async (req, res) => {
    try {
        // Fetch events from database
        const [events] = await pool.execute(`
            SELECT 
                id,
                title,
                description,
                type,
                start_date,
                end_date,
                start_time,
                end_time,
                location,
                target_audience,
                status,
                notes,
                image_url,
                created_at,
                updated_at
            FROM events 
            ORDER BY start_date DESC, created_at DESC
        `);

        console.log(`📋 Fetching all events from database...`);
        console.log(`📊 Found ${events.length} events in database`);

        res.render('events', {
            title: 'Pulse Student - Events',
            page: 'events',
            events: events,
            user: req.user
        });
    } catch (error) {
        console.error('❌ Error fetching events:', error);
        res.render('events', {
            title: 'Pulse Student - Events',
            page: 'events',
            events: [],
            user: req.user
        });
    }
});

// Resources page (protected)
router.get('/resources', authenticateToken, (req, res) => {
    res.render('resources', {
        title: 'Pulse Student - Resources',
        page: 'resources',
        resources: [] // We'll populate this from database later
    });
});

// Meet page (protected)
router.get('/meet', authenticateToken, (req, res) => {
    res.render('meet', {
        title: 'Pulse Student - Meet',
        page: 'meet',
        meetings: [] // We'll populate this from database later
    });
});

// About page (public)
router.get('/about', (req, res) => {
    res.render('about', {
        title: 'Pulse Student - About Us',
        page: 'about'
    });
});

// Profile page (authenticated users only)
router.get('/profile', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        
        // Get user details
        const [userRows] = await pool.execute(
            'SELECT * FROM users WHERE id = ?',
            [userId]
        );
        
        if (userRows.length === 0) {
            return res.redirect('/login');
        }
        
        const user = userRows[0];
        
        // Get user's posts with stats
        const [userPosts] = await pool.execute(`
            SELECT 
                id, title, description, votes, status, admin_notes, created_at,
                CASE 
                    WHEN status = 'pending' THEN 'Pending Review'
                    WHEN status = 'in_progress' THEN 'In Progress'
                    WHEN status = 'resolved' THEN 'Resolved'
                    WHEN status = 'rejected' THEN 'Rejected'
                    ELSE 'Unknown'
                END as status_display
            FROM posts 
            WHERE user_id = ? 
            ORDER BY created_at DESC
        `, [userId]);

        // Get user's notifications (especially deleted posts)
        const [notifications] = await pool.execute(`
            SELECT 
                id, type, title, message, admin_remark, post_data, is_read, created_at
            FROM notifications 
            WHERE user_id = ? 
            ORDER BY created_at DESC
            LIMIT 50
        `, [userId]);
        
        // Helper functions for formatting
        const getTimeAgo = (date) => {
            const now = new Date();
            const diffTime = Math.abs(now - new Date(date));
            const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
            const diffHours = Math.floor(diffTime / (1000 * 60 * 60));
            const diffMinutes = Math.floor(diffTime / (1000 * 60));
            
            if (diffDays > 0) {
                return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
            } else if (diffHours > 0) {
                return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
            } else if (diffMinutes > 0) {
                return `${diffMinutes} minute${diffMinutes > 1 ? 's' : ''} ago`;
            } else {
                return 'Just now';
            }
        };

        const getStatusColor = (status) => {
            switch (status) {
                case 'pending': return '#f59e0b'; // Yellow
                case 'in_progress': return '#3b82f6'; // Blue
                case 'resolved': return '#10b981'; // Green
                case 'rejected': return '#ef4444'; // Red
                default: return '#f59e0b';
            }
        };
        
        // Calculate user stats
        const totalPosts = userPosts.length;
        const resolvedPosts = userPosts.filter(post => post.status === 'resolved').length;
        const totalVotes = userPosts.reduce((sum, post) => sum + (post.votes || 0), 0);
        
        // Format posts with time ago
        const formattedPosts = userPosts.map(post => ({
            ...post,
            timeAgo: getTimeAgo(post.created_at),
            statusColor: getStatusColor(post.status)
        }));

        // Format notifications with time ago and parse post data
        const formattedNotifications = notifications.map(notification => {
            let postData = null;
            try {
                if (notification.post_data) {
                    postData = JSON.parse(notification.post_data);
                }
            } catch (error) {
                console.error('Error parsing post data:', error);
            }

            return {
                ...notification,
                timeAgo: getTimeAgo(notification.created_at),
                postData: postData
            };
        });
        
        res.render('profile', {
            title: 'My Profile - Pulse Student',
            page: 'profile',
            user: user,
            userPosts: formattedPosts,
            notifications: formattedNotifications,
            userStats: {
                totalPosts: totalPosts,
                resolvedPosts: resolvedPosts,
                totalVotes: totalVotes,
                contributions: resolvedPosts // For now, contributions = resolved posts
            }
        });
        
    } catch (error) {
        console.error('Error loading profile:', error);
        res.redirect('/?error=Failed to load profile. Please try again.');
    }
});

// Delete user's own post
router.delete('/profile/posts/:id', authenticateToken, async (req, res) => {
    try {
        const postId = req.params.id;
        const userId = req.user.id;
        
        // Verify the post belongs to the user
        const [postRows] = await pool.execute(
            'SELECT user_id FROM posts WHERE id = ?',
            [postId]
        );
        
        if (postRows.length === 0) {
            return res.status(404).json({ success: false, error: 'Post not found' });
        }
        
        if (postRows[0].user_id !== userId) {
            return res.status(403).json({ success: false, error: 'Unauthorized to delete this post' });
        }
        
        // Delete the post
        await pool.execute('DELETE FROM posts WHERE id = ? AND user_id = ?', [postId, userId]);
        
        res.json({ success: true, message: 'Post deleted successfully' });
        
    } catch (error) {
        console.error('Error deleting post:', error);
        res.status(500).json({ success: false, error: 'Failed to delete post' });
    }
});

// Admin panel (admin only) - Redirect to dashboard
router.get('/admin', authenticateToken, requireAdmin, (req, res) => {
    res.redirect('/admin/dashboard');
});

// Notification API Routes
router.get('/api/notifications', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        
        // Get user's notifications
        const [notifications] = await pool.execute(`
            SELECT 
                id, type, title, message, admin_remark, post_data, is_read, created_at
            FROM notifications 
            WHERE user_id = ? 
            ORDER BY created_at DESC
            LIMIT 20
        `, [userId]);

        // Helper function for formatting time ago
        const getTimeAgo = (date) => {
            const now = new Date();
            const diffTime = Math.abs(now - new Date(date));
            const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
            const diffHours = Math.floor(diffTime / (1000 * 60 * 60));
            const diffMinutes = Math.floor(diffTime / (1000 * 60));
            
            if (diffDays > 0) {
                return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
            } else if (diffHours > 0) {
                return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
            } else if (diffMinutes > 0) {
                return `${diffMinutes} minute${diffMinutes > 1 ? 's' : ''} ago`;
            } else {
                return 'Just now';
            }
        };

        // Format notifications with time ago
        const formattedNotifications = notifications.map(notification => ({
            ...notification,
            timeAgo: getTimeAgo(notification.created_at)
        }));

        // Count unread notifications
        const unreadCount = notifications.filter(n => !n.is_read).length;

        res.json({
            success: true,
            notifications: formattedNotifications,
            unreadCount: unreadCount
        });

    } catch (error) {
        console.error('Error loading notifications:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to load notifications'
        });
    }
});

router.get('/api/notifications/count', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        
        const [countResult] = await pool.execute(
            'SELECT COUNT(*) as unread FROM notifications WHERE user_id = ? AND is_read = FALSE',
            [userId]
        );

        res.json({
            success: true,
            unreadCount: countResult[0].unread
        });

    } catch (error) {
        console.error('Error loading notification count:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to load notification count'
        });
    }
});

router.post('/api/notifications/:id/read', authenticateToken, async (req, res) => {
    try {
        const notificationId = req.params.id;
        const userId = req.user.id;
        
        // Mark notification as read (only if it belongs to the user)
        await pool.execute(
            'UPDATE notifications SET is_read = TRUE WHERE id = ? AND user_id = ?',
            [notificationId, userId]
        );

        res.json({
            success: true,
            message: 'Notification marked as read'
        });

    } catch (error) {
        console.error('Error marking notification as read:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to mark notification as read'
        });
    }
});

router.post('/api/notifications/mark-all-read', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        
        // Mark all notifications as read for the user
        await pool.execute(
            'UPDATE notifications SET is_read = TRUE WHERE user_id = ? AND is_read = FALSE',
            [userId]
        );

        res.json({
            success: true,
            message: 'All notifications marked as read'
        });

    } catch (error) {
        console.error('Error marking all notifications as read:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to mark all notifications as read'
        });
    }
});

// Notifications page route
router.get('/notifications', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        
        // Get user's notifications with admin info
        const [notifications] = await pool.execute(`
            SELECT 
                n.*,
                u.name as admin_name
            FROM notifications n
            LEFT JOIN users u ON n.admin_id = u.id
            WHERE n.user_id = ?
            ORDER BY n.created_at DESC
        `, [userId]);

        // Helper function to get time ago
        const getTimeAgo = (date) => {
            const now = new Date();
            const diffTime = Math.abs(now - new Date(date));
            const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
            const diffHours = Math.floor(diffTime / (1000 * 60 * 60));
            const diffMinutes = Math.floor(diffTime / (1000 * 60));
            
            if (diffDays > 0) {
                return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
            } else if (diffHours > 0) {
                return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
            } else if (diffMinutes > 0) {
                return `${diffMinutes} minute${diffMinutes > 1 ? 's' : ''} ago`;
            } else {
                return 'Just now';
            }
        };

        // Format notifications with time ago and parse post data
        const formattedNotifications = notifications.map(notification => {
            let postData = null;
            if (notification.post_data) {
                try {
                    postData = JSON.parse(notification.post_data);
                } catch (e) {
                    console.error('Error parsing post data:', e);
                }
            }

            return {
                ...notification,
                timeAgo: getTimeAgo(notification.created_at),
                postData
            };
        });

        // Count unread notifications
        const unreadCount = notifications.filter(n => !n.is_read).length;

        res.render('notifications', {
            title: 'My Notifications',
            user: req.user,
            notifications: formattedNotifications,
            unreadCount
        });
    } catch (error) {
        console.error('Error loading notifications page:', error);
        res.status(500).render('error', {
            message: 'Failed to load notifications page'
        });
    }
});

// Delete notification API
router.delete('/api/notifications/:id', authenticateToken, async (req, res) => {
    try {
        const notificationId = req.params.id;
        const userId = req.user.id;

        // Verify notification belongs to user
        const [notification] = await pool.execute(
            'SELECT id FROM notifications WHERE id = ? AND user_id = ?',
            [notificationId, userId]
        );

        if (notification.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Notification not found'
            });
        }

        // Delete notification
        await pool.execute(
            'DELETE FROM notifications WHERE id = ? AND user_id = ?',
            [notificationId, userId]
        );

        res.json({
            success: true,
            message: 'Notification deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting notification:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete notification'
        });
    }
});

module.exports = router;