const express = require('express');
const router = express.Router();
const { createPost, getAllPosts, getUserPosts, updatePostStatus, deletePost } = require('../controllers/postController');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

// Create new post (requires authentication) - with image upload
router.post('/create-post', authenticateToken, (req, res, next) => {
    // Get upload middleware from app.locals
    const upload = req.app.locals.upload;
    upload.single('postImage')(req, res, (err) => {
        if (err) {
            console.error('❌ File upload error:', err.message);
            return res.status(400).json({ 
                success: false, 
                error: err.message || 'File upload failed' 
            });
        }
        next();
    });
}, createPost);

// Get user's posts (requires authentication)
router.get('/my-posts', authenticateToken, getUserPosts);

// Update post status (admin only)
router.put('/posts/:postId/status', authenticateToken, requireAdmin, updatePostStatus);

// Delete post (user can delete own posts, admin can delete any)
router.delete('/posts/:postId', authenticateToken, deletePost);

// Get all posts (public route for API access)
router.get('/api/posts', async (req, res) => {
    try {
        const { getAllPosts } = require('../controllers/postController');
        const posts = await getAllPosts();
        res.json({ success: true, posts });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Failed to fetch posts' });
    }
});

module.exports = router;