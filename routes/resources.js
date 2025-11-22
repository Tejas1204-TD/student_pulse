const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { pool } = require('../config/database');

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, '..', 'uploads', 'resources');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadsDir);
    },
    filename: function (req, file, cb) {
        // Create unique filename with timestamp and random string
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname);
        const name = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9]/g, '_');
        cb(null, `${name}_${uniqueSuffix}${ext}`);
    }
});

// File filter for allowed file types (PDF and Images only)
const fileFilter = (req, file, cb) => {
    const allowedTypes = [
        'application/pdf',
        'image/jpeg',
        'image/jpg', 
        'image/png',
        'image/gif'
    ];
    
    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Invalid file type. Only PDF, JPG, PNG, and GIF files are allowed.'), false);
    }
};

const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 50 * 1024 * 1024 // 50MB limit
    }
});

// Authentication middleware
const authenticateUser = async (req, res, next) => {
    const token = req.cookies.token;
    
    if (!token) {
        return res.status(401).json({ error: 'Authentication required' });
    }
    
    try {
        const jwt = require('jsonwebtoken');
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        const [users] = await pool.execute(
            'SELECT id, name, email, role FROM users WHERE id = ?',
            [decoded.userId]
        );
        
        if (users.length === 0) {
            return res.status(401).json({ error: 'User not found' });
        }
        
        req.user = users[0];
        next();
    } catch (error) {
        return res.status(401).json({ error: 'Invalid token' });
    }
};

// Routes

// GET - Resources main page with filters and search
router.get('/', async (req, res) => {
    try {
        const isAuthenticated = !!req.cookies.token;
        let user = null;
        
        if (isAuthenticated) {
            try {
                const jwt = require('jsonwebtoken');
                const decoded = jwt.verify(req.cookies.token, process.env.JWT_SECRET);
                const [users] = await pool.execute(
                    'SELECT id, name, email, role FROM users WHERE id = ?',
                    [decoded.userId]
                );
                if (users.length > 0) {
                    user = users[0];
                }
            } catch (error) {
                // Token invalid, continue as guest
            }
        }
        
        // Get filter parameters
        const { branch, year, semester, subject, search, sort } = req.query;
        
        // Build query
        let query = `
            SELECT r.*, u.name as uploader_name 
            FROM resources r 
            JOIN users u ON r.uploaded_by = u.id 
            WHERE r.is_active = TRUE
        `;
        
        const queryParams = [];
        
        if (branch) {
            query += ' AND r.branch = ?';
            queryParams.push(branch);
        }
        
        if (year) {
            query += ' AND r.year = ?';
            queryParams.push(year);
        }
        
        if (semester) {
            query += ' AND r.semester = ?';
            queryParams.push(semester);
        }
        
        if (subject) {
            query += ' AND r.subject LIKE ?';
            queryParams.push(`%${subject}%`);
        }
        
        if (search) {
            query += ' AND (r.title LIKE ? OR r.description LIKE ? OR r.subject LIKE ?)';
            queryParams.push(`%${search}%`, `%${search}%`, `%${search}%`);
        }
        
        // Add sorting
        if (sort === 'newest') {
            query += ' ORDER BY r.upload_date DESC';
        } else if (sort === 'popular') {
            query += ' ORDER BY r.download_count DESC';
        } else if (sort === 'name') {
            query += ' ORDER BY r.title ASC';
        } else {
            query += ' ORDER BY r.upload_date DESC';
        }
        
        query += ' LIMIT 50'; // Limit results
        
        const [resources] = await pool.execute(query, queryParams);
        
        // Get unique branches, years, and subjects for filters
        const [branches] = await pool.execute('SELECT DISTINCT branch FROM resources WHERE is_active = TRUE ORDER BY branch');
        const [years] = await pool.execute('SELECT DISTINCT year FROM resources WHERE is_active = TRUE ORDER BY year');
        const [subjects] = await pool.execute('SELECT DISTINCT subject FROM resources WHERE is_active = TRUE ORDER BY subject');
        
        res.render('resources', {
            title: 'Resources - Pulse Student',
            isAuthenticated,
            user,
            resources,
            branches: branches.map(b => b.branch),
            years: years.map(y => y.year),
            subjects: subjects.map(s => s.subject),
            filters: { branch, year, semester, subject, search, sort }
        });
    } catch (error) {
        console.error('Error loading resources:', error);
        res.status(500).render('error', { 
            message: 'Failed to load resources',
            error: process.env.NODE_ENV === 'development' ? error : {}
        });
    }
});

// POST - Upload resource (inline form)
router.post('/upload-inline', authenticateUser, upload.single('resourceFile'), async (req, res) => {
    try {
        if (!req.file) {
            return res.redirect('/resources?error=No file uploaded');
        }
        
        const { title, subject, branch, year } = req.body;
        
        // Validate required fields
        if (!title || !subject || !branch || !year) {
            // Delete uploaded file if validation fails
            fs.unlinkSync(req.file.path);
            return res.redirect('/resources?error=Missing required fields');
        }
        
        // Insert into database
        const [result] = await pool.execute(`
            INSERT INTO resources (
                title, description, subject, branch, year,
                file_path, file_name, original_name, file_size, 
                file_type, mime_type, uploaded_by
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
            title,
            '',
            subject,
            branch,
            parseInt(year),
            req.file.path,
            req.file.filename,
            req.file.originalname,
            req.file.size,
            path.extname(req.file.originalname).toLowerCase(),
            req.file.mimetype,
            req.user.id
        ]);
        
        res.redirect('/resources?success=Resource uploaded successfully!');
        
    } catch (error) {
        console.error('Error uploading resource:', error);
        
        // Delete uploaded file on error
        if (req.file && fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }
        
        res.redirect('/resources?error=Failed to upload resource');
    }
});

// GET - Download resource
router.get('/download/:id', async (req, res) => {
    try {
        const resourceId = req.params.id;
        
        // Get resource details
        const [resources] = await pool.execute(
            'SELECT * FROM resources WHERE id = ? AND is_active = TRUE',
            [resourceId]
        );
        
        if (resources.length === 0) {
            return res.status(404).json({ error: 'Resource not found' });
        }
        
        const resource = resources[0];
        
        // Check if file exists
        if (!fs.existsSync(resource.file_path)) {
            return res.status(404).json({ error: 'File not found' });
        }
        
        // Increment download count
        await pool.execute(
            'UPDATE resources SET download_count = download_count + 1 WHERE id = ?',
            [resourceId]
        );
        
        // Set headers for download
        res.setHeader('Content-Disposition', `attachment; filename="${resource.original_name}"`);
        res.setHeader('Content-Type', resource.mime_type);
        
        // Send file
        res.sendFile(path.resolve(resource.file_path));
        
    } catch (error) {
        console.error('Error downloading resource:', error);
        res.status(500).json({ error: 'Failed to download resource' });
    }
});

// DELETE - Delete resource (only by uploader or admin)
router.delete('/:id', authenticateUser, async (req, res) => {
    try {
        const resourceId = req.params.id;
        
        // Get resource details
        const [resources] = await pool.execute(
            'SELECT * FROM resources WHERE id = ?',
            [resourceId]
        );
        
        if (resources.length === 0) {
            return res.status(404).json({ error: 'Resource not found' });
        }
        
        const resource = resources[0];
        
        // Check if user can delete (owner or admin)
        if (resource.uploaded_by !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Not authorized to delete this resource' });
        }
        
        // Mark as inactive instead of deleting
        await pool.execute(
            'UPDATE resources SET is_active = FALSE WHERE id = ?',
            [resourceId]
        );
        
        res.json({ success: true, message: 'Resource deleted successfully' });
        
    } catch (error) {
        console.error('Error deleting resource:', error);
        res.status(500).json({ error: 'Failed to delete resource' });
    }
});

module.exports = router;