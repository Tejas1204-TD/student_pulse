const express = require('express');
const router = express.Router();
const passwordResetController = require('../controllers/passwordResetController');

// Forgot Password Routes
router.post('/forgot-password', passwordResetController.forgotPassword);
router.post('/verify-reset-otp', passwordResetController.verifyResetOtp);
router.post('/reset-password', passwordResetController.resetPassword);
router.post('/resend-reset-otp', passwordResetController.resendResetOtp);

// Render Pages
router.get('/', (req, res) => {
    // Redirect to the forgot password page when accessing /password-reset
    res.redirect('/password-reset/forgot-password');
});

router.get('/forgot-password', (req, res) => {
    res.render('forgot-password');
});

router.get('/verify-reset-otp', (req, res) => {
    const email = req.query.email || '';
    res.render('verify-reset-otp', { email });
});

router.get('/reset-password', (req, res) => {
    const email = req.query.email || '';
    res.render('reset-password', { email, otpBased: true });
});

module.exports = router;