const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { authenticateToken, requireAdmin } = require('../middleware/auth');
const {
    getAllEvents,
    createEvent,
    deleteEvent,
    getSingleEvent,
    verifyAdminForEvent
} = require('../controllers/eventController');

// Configure multer for image uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'public/uploads/events/');
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'event-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    fileFilter: (req, file, cb) => {
        // If no file is uploaded, allow it (optional upload)
        if (!file) {
            return cb(null, true);
        }
        
        // If file exists, check if it's an image
        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
        if (allowedTypes.includes(file.mimetype)) {
            console.log(`✅ Valid image file: ${file.originalname} (${file.mimetype})`);
            cb(null, true);
        } else {
            console.log(`❌ Invalid file type: ${file.originalname} (${file.mimetype})`);
            cb(new Error(`Only image files are allowed. You uploaded: ${file.mimetype}`), false);
        }
    },
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB limit
    }
});

// Get all events (Students can view)
router.get('/', authenticateToken, getAllEvents);

// Verify admin for event creation
router.post('/verify-admin', authenticateToken, verifyAdminForEvent);

// Create event (Admin only) - with optional image upload
router.post('/create', authenticateToken, requireAdmin, upload.fields([{name: 'eventImage', maxCount: 1}]), createEvent);

// Get single event (Admin only - for editing)
router.get('/:eventId', authenticateToken, requireAdmin, getSingleEvent);

// Delete event (Admin only)
router.delete('/:eventId', authenticateToken, requireAdmin, deleteEvent);

module.exports = router;