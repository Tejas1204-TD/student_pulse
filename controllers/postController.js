const { pool } = require('../config/database');

// Helper function to determine if request expects JSON
const isJsonRequest = (req) => {
    // Check various indicators that this is an AJAX/JSON request
    return req.get('Content-Type') === 'application/json' || 
           req.get('Accept')?.includes('application/json') ||
           req.xhr ||  // XMLHttpRequest header
           req.originalUrl.includes('/create-post') ||  // Our specific endpoint
           req.get('X-Requested-With') === 'XMLHttpRequest';
};

// Helper function to send appropriate response
const sendResponse = (res, data, isJson = false) => {
    if (isJson) {
        return res.json(data.json);
    } else {
        if (data.redirect) {
            return res.redirect(data.redirect);
        } else if (data.status) {
            return res.status(data.status).render(data.view, data.data);
        } else {
            return res.render(data.view, data.data);
        }
    }
};

// Create a new post
const createPost = async (req, res) => {
    try {
        const { title, description, category, priority } = req.body;
        const userId = req.user.id;
        const isJson = isJsonRequest(req);
        
        // Handle uploaded image
        let imageUrl = null;
        if (req.file) {
            // Create relative path for database storage
            imageUrl = `/uploads/${req.file.filename}`;
            console.log('📷 Image uploaded:', imageUrl);
        }

        console.log('📝 Creating new post:', { title, category, priority, userId, hasImage: !!imageUrl });

        // Validation
        if (!title || !description || !category) {
            console.log('❌ Validation failed:', { title: !!title, description: !!description, category: !!category });
            
            // For /create-post endpoint, always return JSON since it's AJAX-only
            if (req.originalUrl.includes('/create-post')) {
                return res.status(400).json({ 
                    success: false, 
                    error: 'Title, description, and category are required' 
                });
            }
            
            const errorData = {
                status: 400,
                view: 'index',
                data: {
                    title: 'Pulse Student - Home',
                    page: 'home',
                    error: 'Title, description, and category are required',
                    user: req.user
                },
                json: { success: false, error: 'Title, description, and category are required' }
            };
            return sendResponse(res, errorData, isJson);
        }

        // Insert post into database with image URL
        const [result] = await pool.execute(
            `INSERT INTO posts (user_id, title, description, category, priority, image_url) 
             VALUES (?, ?, ?, ?, ?, ?)`,
            [userId, title, description, category, priority || 'medium', imageUrl]
        );

        console.log('✅ New post created:', { id: result.insertId, title, userId });

        // For /create-post endpoint, always return JSON since it's AJAX-only
        if (req.originalUrl.includes('/create-post')) {
            console.log('📤 Sending JSON response for AJAX request');
            return res.json({ 
                success: true, 
                message: 'Post created successfully!',
                postId: result.insertId 
            });
        }

        if (isJson) {
            return res.json({ 
                success: true, 
                message: 'Post created successfully!',
                postId: result.insertId 
            });
        } else {
            return res.redirect('/?success=Post created successfully!');
        }

    } catch (error) {
        console.error('❌ Error creating post:', error);
        
        // For /create-post endpoint, always return JSON since it's AJAX-only
        if (req.originalUrl.includes('/create-post')) {
            console.log('📤 Sending JSON error response for AJAX request');
            return res.status(500).json({ 
                success: false, 
                error: 'Something went wrong. Please try again.' 
            });
        }
        
        const errorData = {
            status: 500,
            view: 'index',
            data: {
                title: 'Pulse Student - Home',
                page: 'home',
                error: 'Something went wrong. Please try again.',
                user: req.user
            },
            json: { success: false, error: 'Something went wrong. Please try again.' }
        };
        return sendResponse(res, errorData, isJsonRequest(req));
    }
};

// Get all posts with user information
const getAllPosts = async (req, res) => {
    try {
        console.log('📋 Fetching all posts from database...');
        
        const [posts] = await pool.execute(`
            SELECT 
                p.*,
                u.name as author_name,
                u.branch as author_branch,
                u.year as author_year
            FROM posts p
            JOIN users u ON p.user_id = u.id
            ORDER BY p.created_at DESC
        `);

        console.log(`📊 Found ${posts.length} posts in database`);

        // Format posts for display
        const formattedPosts = posts.map(post => ({
            ...post,
            timeAgo: getTimeAgo(post.created_at),
            statusColor: getStatusColor(post.status),
            priorityColor: getPriorityColor(post.priority)
        }));

        return formattedPosts;
    } catch (error) {
        console.error('❌ Error fetching posts:', error);
        return [];
    }
};

// Get posts by specific user
const getUserPosts = async (req, res) => {
    try {
        const userId = req.params.userId || req.user.id;
        
        const [posts] = await pool.execute(`
            SELECT 
                p.*,
                u.name as author_name,
                u.branch as author_branch,
                u.year as author_year
            FROM posts p
            JOIN users u ON p.user_id = u.id
            WHERE p.user_id = ?
            ORDER BY p.created_at DESC
        `, [userId]);

        const formattedPosts = posts.map(post => ({
            ...post,
            timeAgo: getTimeAgo(post.created_at),
            statusColor: getStatusColor(post.status),
            priorityColor: getPriorityColor(post.priority)
        }));

        if (isJsonRequest(req)) {
            return res.json({ success: true, posts: formattedPosts });
        } else {
            return formattedPosts;
        }
    } catch (error) {
        console.error('❌ Error fetching user posts:', error);
        if (isJsonRequest(req)) {
            return res.status(500).json({ success: false, error: 'Failed to fetch posts' });
        } else {
            return [];
        }
    }
};

// Update post status (admin only)
const updatePostStatus = async (req, res) => {
    try {
        const { postId } = req.params;
        const { status } = req.body;
        const isJson = isJsonRequest(req);

        // Verify admin role
        if (req.user.role !== 'admin') {
            const errorData = {
                status: 403,
                json: { success: false, error: 'Access denied. Admin only.' }
            };
            return sendResponse(res, errorData, isJson);
        }

        await pool.execute(
            'UPDATE posts SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [status, postId]
        );

        console.log('✅ Post status updated:', { postId, status });

        if (isJson) {
            return res.json({ success: true, message: 'Post status updated successfully!' });
        } else {
            return res.redirect('/admin?success=Post status updated!');
        }
    } catch (error) {
        console.error('❌ Error updating post status:', error);
        const errorData = {
            status: 500,
            json: { success: false, error: 'Failed to update post status' }
        };
        return sendResponse(res, errorData, isJsonRequest(req));
    }
};

// Delete post (user can delete own posts, admin can delete any)
const deletePost = async (req, res) => {
    try {
        const { postId } = req.params;
        const isJson = isJsonRequest(req);

        // Check if user owns the post or is admin
        const [posts] = await pool.execute('SELECT user_id FROM posts WHERE id = ?', [postId]);
        
        if (posts.length === 0) {
            const errorData = {
                status: 404,
                json: { success: false, error: 'Post not found' }
            };
            return sendResponse(res, errorData, isJson);
        }

        const post = posts[0];
        if (post.user_id !== req.user.id && req.user.role !== 'admin') {
            const errorData = {
                status: 403,
                json: { success: false, error: 'Access denied' }
            };
            return sendResponse(res, errorData, isJson);
        }

        await pool.execute('DELETE FROM posts WHERE id = ?', [postId]);

        console.log('🗑️ Post deleted:', { postId, userId: req.user.id });

        if (isJson) {
            return res.json({ success: true, message: 'Post deleted successfully!' });
        } else {
            return res.redirect('/?success=Post deleted successfully!');
        }
    } catch (error) {
        console.error('❌ Error deleting post:', error);
        const errorData = {
            status: 500,
            json: { success: false, error: 'Failed to delete post' }
        };
        return sendResponse(res, errorData, isJsonRequest(req));
    }
};

// Helper functions
function getTimeAgo(date) {
    const now = new Date();
    const postDate = new Date(date);
    const diffInSeconds = Math.floor((now - postDate) / 1000);

    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 86400)}d ago`;
    return postDate.toLocaleDateString();
}

function getStatusColor(status) {
    const colors = {
        'pending': '#f59e0b',
        'in_progress': '#3b82f6', 
        'resolved': '#10b981',
        'rejected': '#ef4444'
    };
    return colors[status] || '#6b7280';
}

function getPriorityColor(priority) {
    const colors = {
        'low': '#10b981',
        'medium': '#f59e0b',
        'high': '#f97316', 
        'critical': '#ef4444'
    };
    return colors[priority] || '#6b7280';
}

function getTimeDifference(date) {
    const now = new Date();
    const postDate = new Date(date);
    const diffTime = Math.abs(now - postDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) {
        return '1 day ago';
    } else if (diffDays < 30) {
        return `${diffDays} days ago`;
    } else if (diffDays < 365) {
        const months = Math.floor(diffDays / 30);
        return months === 1 ? '1 month ago' : `${months} months ago`;
    } else {
        const years = Math.floor(diffDays / 365);
        return years === 1 ? '1 year ago' : `${years} years ago`;
    }
}

module.exports = {
    createPost,
    getAllPosts,
    getUserPosts,
    updatePostStatus,
    deletePost,
    getTimeDifference,
    getStatusColor,
    getPriorityColor
};