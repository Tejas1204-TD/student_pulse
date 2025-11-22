const { pool } = require('../config/database');
const { getTimeDifference, getStatusColor, getPriorityColor } = require('./postController');

// Admin Dashboard - Overview
const getAdminDashboard = async (req, res) => {
    try {
        console.log('🔍 Loading admin dashboard...');
        
        // Get counts for dashboard overview
        const [userCount] = await pool.execute('SELECT COUNT(*) as count FROM users WHERE role = "student"');
        const [postCount] = await pool.execute('SELECT COUNT(*) as count FROM posts');
        const [flaggedCount] = await pool.execute('SELECT COUNT(*) as count FROM posts WHERE votes > 1');
        const [pendingCount] = await pool.execute('SELECT COUNT(*) as count FROM posts WHERE status = "pending"');
        
        // Get recent posts for quick overview
        const [recentPosts] = await pool.execute(`
            SELECT p.*, u.name as user_name, u.email as user_email 
            FROM posts p 
            JOIN users u ON p.user_id = u.id 
            ORDER BY p.created_at DESC 
            LIMIT 5
        `);
        
        // Format recent posts
        const formattedRecentPosts = recentPosts.map(post => ({
            ...post,
            timeAgo: getTimeDifference(post.created_at),
            statusColor: getStatusColor(post.status),
            priorityColor: getPriorityColor(post.priority)
        }));
        
        const dashboardData = {
            userCount: userCount[0].count,
            postCount: postCount[0].count,
            flaggedCount: flaggedCount[0].count,
            pendingCount: pendingCount[0].count,
            recentPosts: formattedRecentPosts
        };
        
        console.log('✅ Dashboard data loaded:', {
            users: dashboardData.userCount,
            posts: dashboardData.postCount,
            flagged: dashboardData.flaggedCount
        });
        
        res.render('admin/dashboard', {
            title: 'Pulse Student - Admin Dashboard',
            page: 'admin-dashboard',
            dashboardData,
            flaggedCount: dashboardData.flaggedCount,
            success: req.query.success,
            error: req.query.error,
            user: req.user
        });
        
    } catch (error) {
        console.error('❌ Error loading admin dashboard:', error);
        res.render('admin/dashboard', {
            title: 'Pulse Student - Admin Dashboard',
            page: 'admin-dashboard',
            error: 'Failed to load dashboard data. Please try again.',
            dashboardData: {
                userCount: 0,
                postCount: 0,
                flaggedCount: 0,
                pendingCount: 0,
                recentPosts: []
            },
            flaggedCount: 0,
            user: req.user
        });
    }
};

// Get All Users
const getAllUsers = async (req, res) => {
    try {
        console.log('🔍 Loading all users for admin...');
        
        const [users] = await pool.execute(`
            SELECT u.id, u.name, u.email, u.branch, u.year, u.role, u.created_at,
                   COUNT(p.id) as post_count
            FROM users u 
            LEFT JOIN posts p ON u.id = p.user_id 
            GROUP BY u.id, u.name, u.email, u.branch, u.year, u.role, u.created_at
            ORDER BY u.created_at DESC
        `);
        
        // Format users data
        const formattedUsers = users.map(user => ({
            ...user,
            joinedAgo: getTimeDifference(user.created_at)
        }));
        
        console.log('✅ Users loaded:', formattedUsers.length);
        
        res.render('admin/users', {
            title: 'Pulse Student - Manage Users',
            page: 'admin-users',
            users: formattedUsers,
            success: req.query.success,
            error: req.query.error,
            user: req.user,
            flaggedCount: 0
        });
        
    } catch (error) {
        console.error('❌ Error loading users:', error);
        res.render('admin/users', {
            title: 'Pulse Student - Manage Users',
            page: 'admin-users',
            error: 'Failed to load users. Please try again.',
            users: [],
            user: req.user,
            flaggedCount: 0
        });
    }
};

// Get All Posts or Posts by User
const getAllPosts = async (req, res) => {
    try {
        const userId = req.query.user;
        let posts;
        let pageTitle = 'Pulse Student - Manage Posts';
        let userInfo = null;
        
        if (userId) {
            // Get posts for specific user
            console.log('🔍 Loading posts for user:', userId);
            
            // Get user info first
            const [userDetails] = await pool.execute(
                'SELECT name, email, branch FROM users WHERE id = ?',
                [userId]
            );
            
            if (userDetails.length === 0) {
                return res.render('admin/posts', {
                    title: 'Pulse Student - User Not Found',
                    page: 'admin-posts',
                    posts: [],
                    userInfo: null,
                    error: 'User not found',
                    success: null,
                    user: req.user,
                    flaggedCount: 0
                });
            }
            
            userInfo = userDetails[0];
            pageTitle = `Posts by ${userInfo.name}`;
            
            // Get user's posts
            const [userPosts] = await pool.execute(`
                SELECT p.*, u.name as user_name, u.email as user_email, u.branch as user_branch
                FROM posts p 
                JOIN users u ON p.user_id = u.id 
                WHERE p.user_id = ?
                ORDER BY p.created_at DESC
            `, [userId]);
            
            posts = userPosts;
            console.log('✅ User posts loaded:', posts.length);
        } else {
            // Get all posts
            console.log('🔍 Loading all posts for admin...');
            
            const [allPosts] = await pool.execute(`
                SELECT p.*, u.name as user_name, u.email as user_email, u.branch as user_branch
                FROM posts p 
                JOIN users u ON p.user_id = u.id 
                ORDER BY p.created_at DESC
            `);
            
            posts = allPosts;
            console.log('✅ All posts loaded:', posts.length);
        }
        
        // Format posts data
        const formattedPosts = posts.map(post => ({
            ...post,
            timeAgo: getTimeDifference(post.created_at),
            statusColor: getStatusColor(post.status),
            priorityColor: getPriorityColor(post.priority)
        }));
        
        res.render('admin/posts', {
            title: pageTitle,
            page: 'admin-posts',
            posts: formattedPosts,
            userInfo: userInfo,
            success: req.query.success,
            error: req.query.error,
            user: req.user,
            flaggedCount: 0
        });
        
    } catch (error) {
        console.error('❌ Error loading posts:', error);
        res.render('admin/posts', {
            title: 'Pulse Student - Manage Posts',
            page: 'admin-posts',
            error: 'Failed to load posts. Please try again.',
            posts: [],
            user: req.user,
            flaggedCount: 0
        });
    }
};

// Get Flagged Posts (votes > 1)
const getFlaggedPosts = async (req, res) => {
    try {
        console.log('🔍 Loading flagged posts for admin...');
        
        // Get posts with votes > 1
        const [flaggedPosts] = await pool.execute(`
            SELECT p.*, u.name as user_name, u.email as user_email, 
                   u.branch as user_branch, u.year as user_year, u.id as user_id
            FROM posts p 
            JOIN users u ON p.user_id = u.id 
            WHERE p.votes > 1 
            ORDER BY p.votes DESC, p.created_at DESC
        `);
        
        // Format flagged posts data
        const formattedFlaggedPosts = flaggedPosts.map(post => ({
            ...post,
            timeAgo: getTimeDifference(post.created_at),
            statusColor: getStatusColor(post.status),
            priorityColor: getPriorityColor(post.priority)
        }));
        
        console.log('✅ Flagged posts loaded:', formattedFlaggedPosts.length);
        
        res.render('admin/flagged-posts', {
            title: 'Pulse Student - Flagged Posts',
            page: 'admin-flagged-posts',
            flaggedPosts: formattedFlaggedPosts,
            success: req.query.success,
            error: req.query.error,
            user: req.user,
            flaggedCount: formattedFlaggedPosts.length
        });
        
    } catch (error) {
        console.error('❌ Error loading flagged posts:', error);
        res.render('admin/flagged-posts', {
            title: 'Pulse Student - Flagged Posts',
            page: 'admin-flagged-posts',
            error: 'Failed to load flagged posts. Please try again.',
            flaggedPosts: [],
            user: req.user,
            flaggedCount: 0
        });
    }
};

// Moderate Post (approve/reject/resolve)
const moderatePost = async (req, res) => {
    try {
        const { postId } = req.params;
        const { action, adminNotes } = req.body;
        
        console.log(`� MODERATE POST API CALLED!`);
        console.log(`�🔍 Admin moderating post ${postId} with action: ${action}`);
        console.log(`📝 Admin notes: ${adminNotes}`);
        console.log(`📊 Request body:`, req.body);
        console.log(`📊 Request headers:`, req.headers);
        
        let newStatus;
        switch (action) {
            case 'approve':
                newStatus = 'in_progress';
                break;
            case 'reject':
                newStatus = 'rejected';
                break;
            case 'resolve':
                newStatus = 'resolved';
                break;
            case 'remark':
                // Allow remark without changing status if post is already resolved
                const [postRows] = await pool.execute('SELECT status FROM posts WHERE id = ?', [postId]);
                const currentStatus = postRows[0]?.status;
                
                // Check if adminNotes contains specific keywords to set proper status
                if (adminNotes && adminNotes.includes('resolved') || adminNotes && adminNotes.includes('solved')) {
                    newStatus = 'resolved';
                } else if (adminNotes && adminNotes.includes('priority')) {
                    newStatus = 'in_progress';
                } else if (adminNotes && adminNotes.includes('investigating')) {
                    newStatus = 'in_progress';
                } else if (currentStatus === 'resolved') {
                    // Keep resolved status if adding follow-up notes
                    newStatus = 'resolved';
                } else {
                    newStatus = 'in_progress';
                }
                break;
            case 'delete':
                // Validate delete reason is provided
                if (!adminNotes || adminNotes.trim() === '') {
                    return res.status(400).json({
                        success: false,
                        message: 'Delete reason is required'
                    });
                }

                // Get post details and user information before deletion
                const [postDetails] = await pool.execute(
                    'SELECT p.*, u.email, u.name FROM posts p JOIN users u ON p.user_id = u.id WHERE p.id = ?',
                    [postId]
                );

                if (postDetails.length === 0) {
                    return res.status(404).json({
                        success: false,
                        message: 'Post not found'
                    });
                }

                const post = postDetails[0];
                const deleteTime = new Date();

                // Store notification before deleting the post
                await pool.execute(`
                    INSERT INTO notifications (user_id, type, title, message, admin_remark, post_data, created_at) 
                    VALUES (?, 'post_deleted', ?, ?, ?, ?, NOW())
                `, [
                    post.user_id,
                    `Your post "${post.title}" was deleted`,
                    `Your post titled "${post.title}" has been deleted by admin. Reason: ${adminNotes}`,
                    adminNotes,
                    JSON.stringify({
                        title: post.title,
                        description: post.description,
                        category: post.category,
                        created_at: post.created_at
                    })
                ]);

                // Now delete the post
                await pool.execute('DELETE FROM posts WHERE id = ?', [postId]);

                const adminEmail = req.session?.user?.email || req.user?.email || 'Admin';
                console.log(`✅ Post ${postId} deleted by admin: ${adminEmail}`);
                console.log(`📝 Deletion reason: ${adminNotes}`);
                console.log(`👤 Affected student: ${post.name} (${post.email})`);
                
                return res.json({ 
                    success: true, 
                    message: 'Post deleted successfully',
                    deletionReason: adminNotes,
                    studentNotified: true
                });
                
            default:
                return res.status(400).json({ success: false, error: 'Invalid action' });
        }
        
        // Update post status and add admin notes
        await pool.execute(
            'UPDATE posts SET status = ?, admin_notes = ?, updated_at = NOW() WHERE id = ?',
            [newStatus, adminNotes || null, postId]
        );
        
        console.log(`✅ Post ${postId} updated: status=${newStatus}, notes=${adminNotes}`);
        
        console.log(`✅ Post ${postId} status updated to ${newStatus}`);
        
        // Return JSON response for AJAX requests
        if (req.get('Content-Type') === 'application/json' || req.get('Accept')?.includes('application/json')) {
            return res.json({ 
                success: true, 
                message: `Post ${action}d successfully`,
                newStatus: newStatus
            });
        }
        
        // Redirect for form submissions
        res.redirect(`/admin/posts?success=Post ${action}d successfully`);
        
    } catch (error) {
        console.error('❌ Error moderating post:', error);
        
        if (req.get('Content-Type') === 'application/json' || req.get('Accept')?.includes('application/json')) {
            return res.status(500).json({ success: false, error: 'Failed to moderate post' });
        }
        
        res.redirect('/admin/posts?error=Failed to moderate post');
    }
};

// Add Admin Remark to Post
const addAdminRemark = async (req, res) => {
    try {
        const { postId } = req.params;
        const { type, remark } = req.body;
        
        console.log(`🔍 Admin adding remark to post ${postId}: ${type} - ${remark}`);
        
        if (!remark || !type) {
            return res.status(400).json({ 
                success: false, 
                error: 'Remark type and text are required' 
            });
        }
        
        // Update post with admin remark and status based on type
        let newStatus;
        switch (type) {
            case 'solve':
                newStatus = 'resolved';
                break;
            case 'pending':
                newStatus = 'pending';
                break;
            case 'under-review':
                newStatus = 'in_progress';
                break;
            case 'needs-info':
                newStatus = 'pending';
                break;
            case 'duplicate':
                newStatus = 'rejected';
                break;
            case 'rejected':
                newStatus = 'rejected';
                break;
            default:
                newStatus = 'in_progress';
        }
        
        await pool.execute(
            'UPDATE posts SET admin_notes = ?, status = ?, updated_at = NOW() WHERE id = ?',
            [remark, newStatus, postId]
        );
        
        console.log(`✅ Admin remark added to post ${postId} with status ${newStatus}`);
        
        res.json({ 
            success: true, 
            message: 'Admin remark saved successfully',
            newStatus: newStatus
        });
        
    } catch (error) {
        console.error('❌ Error adding admin remark:', error);
        res.status(500).json({ 
            success: false, 
            error: 'Failed to save admin remark' 
        });
    }
};

module.exports = {
    getAdminDashboard,
    getAllUsers,
    getAllPosts,
    getFlaggedPosts,
    moderatePost,
    addAdminRemark
};