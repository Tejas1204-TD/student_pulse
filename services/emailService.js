const nodemailer = require('nodemailer');
const crypto = require('crypto');

class EmailService {
    constructor() {
        // Check if email credentials are provided
        this.isConfigured = process.env.EMAIL_USER && process.env.EMAIL_PASSWORD && 
                           process.env.EMAIL_USER !== 'your-email@gmail.com';
        
        if (this.isConfigured) {
            this.transporter = nodemailer.createTransport({
                service: 'gmail',
                auth: {
                    user: process.env.EMAIL_USER,
                    pass: process.env.EMAIL_PASSWORD
                }
            });
            // Verify transporter configuration
            this.verifyTransporter();
        } else {
            console.log('📧 Email service running in TEST MODE');
            console.log('💡 To enable real emails, add EMAIL_USER and EMAIL_PASSWORD to .env file');
            this.transporter = null;
        }
    }
    
    async verifyTransporter() {
        if (!this.transporter) return;
        
        try {
            await this.transporter.verify();
            console.log('✅ Email service is ready to send emails');
        } catch (error) {
            console.log('⚠️  Email service configuration error:');
            console.log('   Check EMAIL_USER and EMAIL_PASSWORD in your .env file');
            console.log('   For Gmail, use an App Password instead of your regular password');
            console.log('   Error:', error.message);
        }
    }
    
    // Generate secure random token
    generateToken() {
        return crypto.randomBytes(32).toString('hex');
    }
    
    // Send email verification
    async sendVerificationEmail(to, name, token) {
        try {
            const verificationUrl = `${process.env.BASE_URL || 'http://localhost:3001'}/verify-email?token=${token}`;
            
            // Test mode - just log the email
            if (!this.isConfigured) {
                console.log('📧 [TEST MODE] Verification email would be sent to:', to);
                console.log('🔗 Verification link:', verificationUrl);
                console.log('👤 User name:', name);
                return { success: true, messageId: 'test-mode-verification' };
            }
            
            const mailOptions = {
                from: {
                    name: 'Pulse Student Platform',
                    address: process.env.EMAIL_USER || 'noreply@pulseStudent.com'
                },
                to: to,
                subject: '🎓 Verify Your Pulse Student Account',
                html: `
                    <!DOCTYPE html>
                    <html lang="en">
                    <head>
                        <meta charset="UTF-8">
                        <meta name="viewport" content="width=device-width, initial-scale=1.0">
                        <title>Email Verification</title>
                        <style>
                            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; background: #f4f4f4; margin: 0; padding: 20px; }
                            .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 10px; overflow: hidden; box-shadow: 0 0 20px rgba(0,0,0,0.1); }
                            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; }
                            .content { padding: 40px 30px; }
                            .btn { display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; margin: 20px 0; }
                            .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #6c757d; font-size: 14px; }
                            .warning { background: #fff3cd; border: 1px solid #ffeaa7; border-radius: 5px; padding: 15px; margin: 20px 0; color: #856404; }
                        </style>
                    </head>
                    <body>
                        <div class="container">
                            <div class="header">
                                <h1>🎓 Welcome to Pulse Student!</h1>
                                <p>Please verify your email address</p>
                            </div>
                            <div class="content">
                                <h2>Hi ${name}!</h2>
                                <p>Thanks for joining the Pulse Student platform! To complete your registration and start connecting with your campus community, please verify your email address.</p>
                                
                                <div style="text-align: center; margin: 30px 0;">
                                    <a href="${verificationUrl}" class="btn">✅ Verify Email Address</a>
                                </div>
                                
                                <p>Or copy and paste this link in your browser:</p>
                                <p style="background: #f8f9fa; padding: 10px; border-radius: 5px; word-break: break-all; font-family: monospace; font-size: 14px;">${verificationUrl}</p>
                                
                                <div class="warning">
                                    <strong>⏰ Important:</strong> This verification link will expire in 24 hours for security reasons.
                                </div>
                                
                                <p>Once verified, you'll be able to:</p>
                                <ul>
                                    <li>📝 Create and view campus issues</li>
                                    <li>📅 Access campus events</li>
                                    <li>📚 Browse academic resources</li>
                                    <li>👥 Connect with classmates</li>
                                </ul>
                                
                                <p>If you didn't create an account with us, please ignore this email.</p>
                            </div>
                            <div class="footer">
                                <p>© 2025 Pulse Student Platform | Making Campus Life Better</p>
                                <p>If you need help, contact us at support@pulseStudent.com</p>
                            </div>
                        </div>
                    </body>
                    </html>
                `
            };
            
            const info = await this.transporter.sendMail(mailOptions);
            console.log('✅ Verification email sent:', info.messageId);
            return { success: true, messageId: info.messageId };
            
        } catch (error) {
            console.error('❌ Error sending verification email:', error);
            return { success: false, error: error.message };
        }
    }
    
    // Send password reset email
    async sendPasswordResetEmail(to, name, token) {
        try {
            const resetUrl = `${process.env.BASE_URL || 'http://localhost:3001'}/reset-password?token=${token}`;
            
            // Test mode - just log the email
            if (!this.isConfigured) {
                console.log('📧 [TEST MODE] Password reset email would be sent to:', to);
                console.log('🔗 Reset link:', resetUrl);
                console.log('👤 User name:', name);
                return { success: true, messageId: 'test-mode-reset' };
            }
            
            const mailOptions = {
                from: {
                    name: 'Pulse Student Platform',
                    address: process.env.EMAIL_USER || 'noreply@pulseStudent.com'
                },
                to: to,
                subject: '🔐 Reset Your Password - Pulse Student',
                html: `
                    <!DOCTYPE html>
                    <html lang="en">
                    <head>
                        <meta charset="UTF-8">
                        <meta name="viewport" content="width=device-width, initial-scale=1.0">
                        <title>Password Reset</title>
                        <style>
                            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; background: #f4f4f4; margin: 0; padding: 20px; }
                            .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 10px; overflow: hidden; box-shadow: 0 0 20px rgba(0,0,0,0.1); }
                            .header { background: linear-gradient(135deg, #e74c3c 0%, #c0392b 100%); color: white; padding: 30px; text-align: center; }
                            .content { padding: 40px 30px; }
                            .btn { display: inline-block; background: linear-gradient(135deg, #e74c3c 0%, #c0392b 100%); color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; margin: 20px 0; }
                            .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #6c757d; font-size: 14px; }
                            .warning { background: #f8d7da; border: 1px solid #f5c6cb; border-radius: 5px; padding: 15px; margin: 20px 0; color: #721c24; }
                            .security-tip { background: #d4edda; border: 1px solid #c3e6cb; border-radius: 5px; padding: 15px; margin: 20px 0; color: #155724; }
                        </style>
                    </head>
                    <body>
                        <div class="container">
                            <div class="header">
                                <h1>🔐 Password Reset Request</h1>
                                <p>Secure password reset for your account</p>
                            </div>
                            <div class="content">
                                <h2>Hi ${name}!</h2>
                                <p>We received a request to reset your password for your Pulse Student account. If this was you, click the button below to create a new password:</p>
                                
                                <div style="text-align: center; margin: 30px 0;">
                                    <a href="${resetUrl}" class="btn">🔑 Reset Password</a>
                                </div>
                                
                                <p>Or copy and paste this link in your browser:</p>
                                <p style="background: #f8f9fa; padding: 10px; border-radius: 5px; word-break: break-all; font-family: monospace; font-size: 14px;">${resetUrl}</p>
                                
                                <div class="warning">
                                    <strong>⏰ Important:</strong> This reset link will expire in 1 hour for security reasons.
                                </div>
                                
                                <div class="security-tip">
                                    <strong>🛡️ Security Tips:</strong>
                                    <ul style="margin: 10px 0;">
                                        <li>Choose a strong, unique password</li>
                                        <li>Don't share your password with anyone</li>
                                        <li>Use a mix of letters, numbers, and symbols</li>
                                    </ul>
                                </div>
                                
                                <p><strong>Didn't request this?</strong> If you didn't request a password reset, please ignore this email. Your password will remain unchanged, and no further action is needed.</p>
                                
                                <p>For security reasons, we recommend changing your password regularly and using a unique password for your Pulse Student account.</p>
                            </div>
                            <div class="footer">
                                <p>© 2025 Pulse Student Platform | Your Security is Our Priority</p>
                                <p>If you need help, contact us at support@pulseStudent.com</p>
                            </div>
                        </div>
                    </body>
                    </html>
                `
            };
            
            const info = await this.transporter.sendMail(mailOptions);
            console.log('✅ Password reset email sent:', info.messageId);
            return { success: true, messageId: info.messageId };
            
        } catch (error) {
            console.error('❌ Error sending password reset email:', error);
            return { success: false, error: error.message };
        }
    }
    
    // Send welcome email after successful verification
    async sendWelcomeEmail(to, name) {
        try {
            // Test mode - just log the email
            if (!this.isConfigured) {
                console.log('📧 [TEST MODE] Welcome email would be sent to:', to);
                console.log('🎉 Welcome message for:', name);
                return { success: true, messageId: 'test-mode-welcome' };
            }
            
            const mailOptions = {
                from: {
                    name: 'Pulse Student Platform',
                    address: process.env.EMAIL_USER || 'noreply@pulseStudent.com'
                },
                to: to,
                subject: '🎉 Welcome to Pulse Student - You\'re All Set!',
                html: `
                    <!DOCTYPE html>
                    <html lang="en">
                    <head>
                        <meta charset="UTF-8">
                        <meta name="viewport" content="width=device-width, initial-scale=1.0">
                        <title>Welcome to Pulse Student</title>
                        <style>
                            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; background: #f4f4f4; margin: 0; padding: 20px; }
                            .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 10px; overflow: hidden; box-shadow: 0 0 20px rgba(0,0,0,0.1); }
                            .header { background: linear-gradient(135deg, #27ae60 0%, #2ecc71 100%); color: white; padding: 30px; text-align: center; }
                            .content { padding: 40px 30px; }
                            .btn { display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; margin: 20px 0; }
                            .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #6c757d; font-size: 14px; }
                            .feature-box { background: #f8f9fa; border-radius: 5px; padding: 15px; margin: 15px 0; }
                        </style>
                    </head>
                    <body>
                        <div class="container">
                            <div class="header">
                                <h1>🎉 Welcome to Pulse Student!</h1>
                                <p>Your account is now verified and ready to use</p>
                            </div>
                            <div class="content">
                                <h2>Hi ${name}!</h2>
                                <p>Congratulations! Your email has been successfully verified, and your Pulse Student account is now active. You're ready to start making the most of your campus experience!</p>
                                
                                <div style="text-align: center; margin: 30px 0;">
                                    <a href="${process.env.BASE_URL || 'http://localhost:3001'}" class="btn">🚀 Start Exploring</a>
                                </div>
                                
                                <h3>🌟 What you can do now:</h3>
                                
                                <div class="feature-box">
                                    <strong>📝 Report Campus Issues</strong>
                                    <p>Share problems and suggestions to help improve campus life for everyone.</p>
                                </div>
                                
                                <div class="feature-box">
                                    <strong>📅 Discover Events</strong>
                                    <p>Stay updated with the latest campus events, workshops, and activities.</p>
                                </div>
                                
                                <div class="feature-box">
                                    <strong>📚 Access Resources</strong>
                                    <p>Find study materials, important links, and academic resources.</p>
                                </div>
                                
                                <div class="feature-box">
                                    <strong>👥 Connect & Engage</strong>
                                    <p>Vote on issues, join discussions, and be part of the campus community.</p>
                                </div>
                                
                                <p>We're excited to have you as part of the Pulse Student community. Together, we can make campus life better for everyone!</p>
                                
                                <p><strong>Need help getting started?</strong> Check out our platform or contact our support team.</p>
                            </div>
                            <div class="footer">
                                <p>© 2025 Pulse Student Platform | Building Better Campus Communities</p>
                                <p>Questions? Reply to this email or contact support@pulseStudent.com</p>
                            </div>
                        </div>
                    </body>
                    </html>
                `
            };
            
            const info = await this.transporter.sendMail(mailOptions);
            console.log('✅ Welcome email sent:', info.messageId);
            return { success: true, messageId: info.messageId };
            
        } catch (error) {
            console.error('❌ Error sending welcome email:', error);
            return { success: false, error: error.message };
        }
    }
}

module.exports = new EmailService();