const express = require('express');
const router = express.Router();
const { registerUser, loginUser, adminLogin, logoutUser, forgotPassword, resetPassword, verifyEmail, resendVerification, verifyOTP, resendOTP, resetPasswordWithOTP, verifyEmailOtp, verifyPhoneOtp, resendEmailOtp, resendPhoneOtp } = require('../controllers/authController');
const { redirectIfAuthenticated } = require('../middleware/auth');

// Register routes
router.get('/register', redirectIfAuthenticated, (req, res) => {
    res.render('register', {
        title: 'Pulse Student - Register',
        page: 'register',
        error: null,
        success: null,
        formData: null
    });
});

router.post('/register', redirectIfAuthenticated, registerUser);

// Login routes
router.get('/login', redirectIfAuthenticated, (req, res) => {
    res.render('login', {
        title: 'Pulse Student - Login',
        page: 'login',
        error: null,
        formData: null
    });
});

router.post('/login', redirectIfAuthenticated, loginUser);

// Admin login routes
router.get('/admin-login', redirectIfAuthenticated, (req, res) => {
    res.render('admin-login', {
        title: 'Pulse Student - Admin Login',
        page: 'admin-login',
        error: null,
        formData: null
    });
});

router.post('/admin-login', redirectIfAuthenticated, adminLogin);

// Logout route
router.get('/logout', logoutUser);
router.post('/logout', logoutUser);

// Forgot password routes
router.get('/forgot-password', redirectIfAuthenticated, (req, res) => {
    res.render('forgot-password', {
        title: 'Pulse Student - Forgot Password',
        page: 'forgot-password'
    });
});

router.post('/forgot-password', redirectIfAuthenticated, forgotPassword);

// Reset password routes
router.get('/reset-password', redirectIfAuthenticated, (req, res) => {
    const token = req.query.token;
    res.render('reset-password', {
        title: 'Pulse Student - Reset Password',
        page: 'reset-password',
        token: token
    });
});

router.post('/reset-password', redirectIfAuthenticated, resetPassword);

// Email verification routes
router.get('/verify-email', verifyEmail);
router.post('/resend-verification', resendVerification);

// OTP verification routes
router.get('/verify-otp', (req, res) => {
    const email = req.query.email;
    const type = req.query.type;
    
    if (!email || !type) {
        return res.redirect('/login');
    }
    
    res.render('verify-otp', {
        title: 'Verify OTP - Pulse Student',
        page: 'verify-otp',
        email: email,
        type: type,
        verifyUrl: '/auth/verify-otp',
        resendUrl: '/auth/resend-otp'
    });
});

router.post('/verify-otp', verifyOTP);
router.post('/resend-otp', resendOTP);

// OTP-based password reset
router.get('/reset-password-otp', (req, res) => {
    const email = req.query.email;
    const verified = req.query.verified === 'true';
    
    if (!email || !verified) {
        return res.redirect('/forgot-password');
    }
    
    res.render('reset-password', {
        title: 'Reset Password - Pulse Student',
        page: 'reset-password',
        email: email,
        otpBased: true
    });
});

router.post('/reset-password-otp', resetPasswordWithOTP);

// Simple Email OTP verification route  
router.get('/verify-email-otp', (req, res) => {
    const email = req.query.email;
    
    if (!email) {
        return res.redirect('/register');
    }
    
    res.render('verify-email-simple', {
        title: 'Verify Your Email - Pulse Student',
        page: 'verify-email-otp',
        email: email
    });
});

// Dual OTP verification routes (keep for compatibility)
router.get('/verify-dual-otp', (req, res) => {
    const email = req.query.email;
    const phone = req.query.phone;
    
    if (!email || !phone) {
        return res.redirect('/register');
    }
    
    res.render('verify-dual-otp', {
        title: 'Verify Account - Pulse Student',
        page: 'verify-dual-otp',
        email: email,
        phone: phone
    });
});

router.post('/send-email-otp', resendEmailOtp); // New route for sending initial OTP
router.post('/verify-email-otp', verifyEmailOtp);
router.post('/verify-phone-otp', verifyPhoneOtp);
router.post('/resend-email-otp', resendEmailOtp);
router.post('/resend-phone-otp', resendPhoneOtp);

module.exports = router;