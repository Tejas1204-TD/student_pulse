const jwt = require('jsonwebtoken');
const { pool } = require('../config/database');

// Helper function to check if request expects JSON
const isJsonRequest = (req) => {
    return req.headers.accept && req.headers.accept.includes('application/json') ||
           req.headers['content-type'] && req.headers['content-type'].includes('application/json') ||
           req.xhr || 
           req.originalUrl.startsWith('/api/') ||
           req.originalUrl.startsWith('/create-post');
};

// Middleware to check if user is authenticated
const authenticateToken = async (req, res, next) => {
    try {
        // Check for token in cookies first, then Authorization header
        let token = req.cookies.token;
        
        // If no cookie token, check Authorization header
        if (!token && req.headers.authorization) {
            const authHeader = req.headers.authorization;
            if (authHeader.startsWith('Bearer ')) {
                token = authHeader.substring(7);
            }
        }
        
        if (!token) {
            console.log('🚫 No authentication token found');
            if (isJsonRequest(req)) {
                return res.status(401).json({ 
                    success: false, 
                    error: 'Authentication required. Please log in.' 
                });
            }
            return res.redirect('/login');
        }
        
        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        console.log('✅ Token verified for user:', decoded.userId);
        
        try {
            // Get user from database
            const [users] = await pool.execute(
                'SELECT id, name, email, branch, year, role FROM users WHERE id = ?',
                [decoded.userId]
            );
            
            if (users.length === 0) {
                console.log('❌ User not found in database');
                res.clearCookie('token');
                if (isJsonRequest(req)) {
                    return res.status(401).json({ 
                        success: false, 
                        error: 'User not found. Please log in again.' 
                    });
                }
                return res.redirect('/login');
            }
            
            req.user = users[0];
            req.session.userId = users[0].id; // Set session userId for compatibility
            console.log('✅ User authenticated:', req.user.name);
            next();
        } catch (dbError) {
            // If database is not available, create a mock user from token
            console.warn('Database not available, using token data');
            req.user = {
                id: decoded.userId,
                email: decoded.email,
                role: decoded.role,
                name: 'Demo User',
                branch: 'Computer Science',
                year: 3
            };
            next();
        }
    } catch (error) {
        console.error('❌ Authentication error:', error);
        res.clearCookie('token');
        if (isJsonRequest(req)) {
            return res.status(401).json({ 
                success: false, 
                error: 'Invalid authentication. Please log in again.' 
            });
        }
        res.redirect('/login');
    }
};

// Middleware to check if user is admin
const requireAdmin = (req, res, next) => {
    if (!req.user || req.user.role !== 'admin') {
        return res.status(403).render('error', {
            title: 'Access Denied',
            error: 'Admin access required',
            message: 'You need admin privileges to access this page.'
        });
    }
    next();
};

// Middleware to check if user is student
const requireStudent = (req, res, next) => {
    if (!req.user || req.user.role !== 'student') {
        return res.status(403).render('error', {
            title: 'Access Denied',
            error: 'Student access required',
            message: 'This page is only accessible to students.'
        });
    }
    next();
};

// Middleware to redirect authenticated users away from auth pages
const redirectIfAuthenticated = (req, res, next) => {
    const token = req.cookies.token;
    
    if (token) {
        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            if (decoded.role === 'admin') {
                return res.redirect('/admin');
            } else {
                return res.redirect('/');
            }
        } catch (error) {
            // Token is invalid, clear it and continue
            res.clearCookie('token');
        }
    }
    
    next();
};

// Middleware to add user info to all views
const addUserToViews = async (req, res, next) => {
    try {
        const token = req.cookies.token;
        
        if (token) {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            
            try {
                const [users] = await pool.execute(
                    'SELECT id, name, email, branch, year, role FROM users WHERE id = ?',
                    [decoded.userId]
                );
                
                if (users.length > 0) {
                    res.locals.user = users[0];
                    res.locals.isAuthenticated = true;
                } else {
                    res.locals.user = null;
                    res.locals.isAuthenticated = false;
                }
            } catch (dbError) {
                // Database not available, use token data
                res.locals.user = {
                    id: decoded.userId,
                    email: decoded.email,
                    role: decoded.role,
                    name: 'Demo User',
                    branch: 'Computer Science',
                    year: 3
                };
                res.locals.isAuthenticated = true;
            }
        } else {
            res.locals.user = null;
            res.locals.isAuthenticated = false;
        }
        
        next();
    } catch (error) {
        res.locals.user = null;
        res.locals.isAuthenticated = false;
        next();
    }
};

module.exports = {
    authenticateToken,
    requireAdmin,
    requireStudent,
    redirectIfAuthenticated,
    addUserToViews
};