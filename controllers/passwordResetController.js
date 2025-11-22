const { pool } = require('../config/database');
const bcrypt = require('bcryptjs');
const gmailOtpService = require('../services/gmailOtpService');

// Forgot Password - Send OTP
exports.forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;
        
        if (!email) {
            return res.status(400).json({
                success: false,
                message: 'Email is required'
            });
        }
        
        // Check if user exists
        const checkUser = 'SELECT * FROM users WHERE email = ?';
        const [results] = await pool.execute(checkUser, [email]);
        
        if (results.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'No account found with this email address'
            });
        }
        
        const user = results[0];
        
        // Generate OTP
        const otp = gmailOtpService.generateOtp();
        const otpHash = gmailOtpService.hashOtp(otp);
        const otpExpiry = gmailOtpService.getOtpExpiry();
        
        // Update user with OTP
        const updateOtp = `UPDATE users SET otp_code = ?, otp_expires = ?, otp_verified = 0, otp_type = 'reset_password' WHERE email = ?`;
        await pool.execute(updateOtp, [otpHash, otpExpiry, email]);
        
        // Send OTP email
        const emailResult = await gmailOtpService.sendOtpEmail(email, user.name || 'User', otp);
        
        if (emailResult.success) {
            console.log(`✅ Password reset OTP sent to ${email}`);
            res.status(200).json({
                success: true,
                message: 'Password reset OTP sent to your email address',
                email: email
            });
        } else {
            // Even if email fails, OTP is saved, so user can still verify
            console.log(`⚠️ Email sending failed, but OTP saved for ${email}`);
            res.status(200).json({
                success: true,
                message: 'OTP generated successfully',
                email: email,
                note: 'Email delivery may be delayed'
            });
        }
        
    } catch (error) {
        console.error('Forgot password error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error occurred'
        });
    }
};

// Verify OTP for Password Reset
exports.verifyResetOtp = async (req, res) => {
    try {
        const { email, otp } = req.body;
        
        if (!email || !otp) {
            return res.status(400).json({
                success: false,
                message: 'Email and OTP are required'
            });
        }
        
        // Get user with OTP details
        const getUserOtp = `SELECT * FROM users WHERE email = ? AND otp_type = 'reset_password'`;
        const [results] = await pool.execute(getUserOtp, [email]);
        
        if (results.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'No password reset request found for this email'
            });
        }
        
        const user = results[0];
        
        // Check if OTP exists
        if (!user.otp_code) {
            return res.status(400).json({
                success: false,
                message: 'No OTP found. Please request a new password reset.'
            });
        }
        
        // Check if OTP is expired
        if (gmailOtpService.isOtpExpired(user.otp_expires)) {
            return res.status(400).json({
                success: false,
                message: 'OTP has expired. Please request a new password reset.',
                expired: true
            });
        }
        
        // Verify OTP
        if (!gmailOtpService.verifyOtp(otp, user.otp_code)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid OTP. Please check and try again.'
            });
        }
        
        // Mark OTP as verified
        const markVerified = `UPDATE users SET otp_verified = 1 WHERE email = ?`;
        await pool.execute(markVerified, [email]);
        
        console.log(`✅ OTP verified successfully for ${email}`);
        res.status(200).json({
            success: true,
            message: 'OTP verified successfully',
            email: email
        });
        
    } catch (error) {
        console.error('OTP verification error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error occurred'
        });
    }
};

// Reset Password with Verified OTP
exports.resetPassword = async (req, res) => {
    try {
        const { email, newPassword, confirmPassword } = req.body;
        
        if (!email || !newPassword || !confirmPassword) {
            return res.status(400).json({
                success: false,
                message: 'All fields are required'
            });
        }
        
        if (newPassword !== confirmPassword) {
            return res.status(400).json({
                success: false,
                message: 'Passwords do not match'
            });
        }
        
        if (newPassword.length < 6) {
            return res.status(400).json({
                success: false,
                message: 'Password must be at least 6 characters long'
            });
        }
        
        // Check if OTP is verified
        const checkVerification = `SELECT * FROM users WHERE email = ? AND otp_verified = 1 AND otp_type = 'reset_password'`;
        const [results] = await pool.execute(checkVerification, [email]);
        
        if (results.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'OTP not verified. Please verify your OTP first.'
            });
        }
        
        const user = results[0];
        
        // Check if OTP is still valid (not expired)
        if (gmailOtpService.isOtpExpired(user.otp_expires)) {
            return res.status(400).json({
                success: false,
                message: 'OTP has expired. Please request a new password reset.',
                expired: true
            });
        }
        
        // Hash new password
        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(newPassword, saltRounds);
        
        // Update password and clear OTP
        const updatePassword = `UPDATE users SET password = ?, otp_code = NULL, otp_expires = NULL, otp_verified = 0, otp_type = NULL WHERE email = ?`;
        await pool.execute(updatePassword, [hashedPassword, email]);
        
        console.log(`✅ Password reset successfully for ${email}`);
        res.status(200).json({
            success: true,
            message: 'Password reset successfully! You can now login with your new password.'
        });
        
    } catch (error) {
        console.error('Reset password error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error occurred'
        });
    }
};

// Resend OTP
exports.resendResetOtp = async (req, res) => {
    try {
        const { email } = req.body;
        
        if (!email) {
            return res.status(400).json({
                success: false,
                message: 'Email is required'
            });
        }
        
        // Check if user exists and has a pending password reset
        const checkUser = `SELECT * FROM users WHERE email = ? AND otp_type = 'reset_password'`;
        const [results] = await pool.execute(checkUser, [email]);
        
        if (results.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'No password reset request found. Please start a new password reset.'
            });
        }
        
        const user = results[0];
        
        // Generate new OTP
        const otp = gmailOtpService.generateOtp();
        const otpHash = gmailOtpService.hashOtp(otp);
        const otpExpiry = gmailOtpService.getOtpExpiry();
        
        // Update with new OTP
        const updateOtp = `UPDATE users SET otp_code = ?, otp_expires = ?, otp_verified = 0 WHERE email = ?`;
        await pool.execute(updateOtp, [otpHash, otpExpiry, email]);
        
        // Send new OTP email
        const emailResult = await gmailOtpService.sendOtpEmail(email, user.name || 'User', otp);
        
        if (emailResult.success) {
            console.log(`✅ New password reset OTP sent to ${email}`);
            res.status(200).json({
                success: true,
                message: 'New OTP sent to your email address'
            });
        } else {
            console.log(`⚠️ Email sending failed, but new OTP saved for ${email}`);
            res.status(200).json({
                success: true,
                message: 'New OTP generated successfully',
                note: 'Email delivery may be delayed'
            });
        }
        
    } catch (error) {
        console.error('Resend OTP error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error occurred'
        });
    }
};

module.exports = {
    forgotPassword: exports.forgotPassword,
    verifyResetOtp: exports.verifyResetOtp,
    resetPassword: exports.resetPassword,
    resendResetOtp: exports.resendResetOtp
};