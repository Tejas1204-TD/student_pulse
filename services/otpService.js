const crypto = require('crypto');
const nodemailer = require('nodemailer');

class OTPService {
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
            console.log('📧 OTP Service initialized with REAL EMAIL sending');
            console.log('📫 Emails will be sent to actual Gmail addresses');
            this.verifyTransporter();
        } else {
            console.log('🔢 OTP Service initialized in TEST MODE');
            console.log('💡 OTPs will be logged to console for development');
            this.transporter = null;
        }
    }
    
    async verifyTransporter() {
        if (!this.transporter) return;
        
        try {
            await this.transporter.verify();
            console.log('✅ OTP Email service is ready to send real emails');
        } catch (error) {
            console.log('⚠️  OTP Email service configuration error:');
            console.log('   Check EMAIL_USER and EMAIL_PASSWORD in your .env file');
            console.log('   For Gmail, use an App Password instead of your regular password');
            console.log('   Error:', error.message);
            this.transporter = null; // Fallback to test mode
        }
    }
    
    // Generate 6-digit OTP
    generateOTP() {
        return Math.floor(100000 + Math.random() * 900000).toString();
    }
    
    // Send OTP for registration
    async sendRegistrationOTP(email, name, otp) {
        try {
            if (this.transporter) {
                // Send real email
                const mailOptions = {
                    from: `"Pulse Student" <${process.env.EMAIL_USER}>`,
                    to: email,
                    subject: 'Welcome to Pulse Student - Verify Your Account 🎓',
                    html: `
                    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                        <div style="text-align: center; margin-bottom: 30px;">
                            <h1 style="color: #667eea; margin: 0;">🎓 Pulse Student</h1>
                            <p style="color: #666; font-size: 16px;">Welcome to our community!</p>
                        </div>
                        
                        <div style="background: #f8f9fa; padding: 30px; border-radius: 10px; text-align: center;">
                            <h2 style="color: #333; margin-bottom: 20px;">Hi ${name}! 👋</h2>
                            <p style="color: #666; font-size: 16px; margin-bottom: 30px;">
                                Welcome to Pulse Student! Your OTP for account verification is:
                            </p>
                            
                            <div style="background: #667eea; color: white; padding: 20px; border-radius: 8px; margin: 20px 0; font-size: 32px; font-weight: bold; letter-spacing: 4px;">
                                ${otp}
                            </div>
                            
                            <p style="color: #999; font-size: 14px; margin-top: 20px;">
                                ⏰ This OTP will expire in 5 minutes<br>
                                🔐 Keep this code confidential
                            </p>
                        </div>
                        
                        <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee;">
                            <p style="color: #999; font-size: 12px;">
                                If you didn't request this, please ignore this email.<br>
                                © 2025 Pulse Student. All rights reserved.
                            </p>
                        </div>
                    </div>
                    `
                };
                
                const info = await this.transporter.sendMail(mailOptions);
                console.log('✅ Registration OTP email sent successfully to:', email);
                console.log('📧 Message ID:', info.messageId);
                return { success: true, messageId: info.messageId };
                
            } else {
                // Test mode - console logging
                console.log('\n📧 ===========================================');
                console.log('📧 REGISTRATION OTP EMAIL (TEST MODE)');
                console.log('📧 ===========================================');
                console.log(`📧 To: ${email}`);
                console.log(`📧 Subject: Welcome to Pulse Student - Verify Your Account`);
                console.log('📧 Content:');
                console.log(`📧 Hi ${name},`);
                console.log(`📧 Welcome to Pulse Student! Your OTP for registration is:`);
                console.log(`📧`);
                console.log(`📧 🔢 OTP: ${otp}`);
                console.log(`📧`);
                console.log(`📧 This OTP will expire in 5 minutes.`);
                console.log(`📧 Please enter this OTP to complete your registration.`);
                console.log(`📧`);
                console.log(`📧 If you didn't request this, please ignore this email.`);
                console.log(`📧`);
                console.log(`📧 Best regards,`);
                console.log(`📧 Pulse Student Team`);
                console.log('📧 ===========================================\n');
                
                return { success: true, messageId: 'test-registration-' + Date.now() };
            }
        } catch (error) {
            console.error('❌ Error sending registration OTP:', error.message);
            return { success: false, error: error.message };
        }
    }
    
    // Send OTP for password reset
    async sendPasswordResetOTP(email, name, otp) {
        try {
            if (this.transporter) {
                // Send real email
                const mailOptions = {
                    from: `"Pulse Student Security" <${process.env.EMAIL_USER}>`,
                    to: email,
                    subject: 'Password Reset OTP - Pulse Student 🔐',
                    html: `
                    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                        <div style="text-align: center; margin-bottom: 30px;">
                            <h1 style="color: #e74c3c; margin: 0;">🔐 Pulse Student</h1>
                            <p style="color: #666; font-size: 16px;">Password Reset Request</p>
                        </div>
                        
                        <div style="background: #fff5f5; border-left: 4px solid #e74c3c; padding: 30px; border-radius: 0 10px 10px 0;">
                            <h2 style="color: #333; margin-bottom: 20px;">Hi ${name}! 👋</h2>
                            <p style="color: #666; font-size: 16px; margin-bottom: 20px;">
                                You requested to reset your password for your Pulse Student account.
                            </p>
                            <p style="color: #666; font-size: 16px; margin-bottom: 30px;">
                                Your verification OTP is:
                            </p>
                            
                            <div style="background: #e74c3c; color: white; padding: 20px; border-radius: 8px; margin: 20px 0; font-size: 32px; font-weight: bold; letter-spacing: 4px; text-align: center;">
                                ${otp}
                            </div>
                            
                            <div style="background: #f8f9fa; padding: 15px; border-radius: 6px; margin: 20px 0;">
                                <p style="color: #666; font-size: 14px; margin: 0;">
                                    ⏰ <strong>Expires in 5 minutes</strong><br>
                                    🔐 Keep this code confidential<br>
                                    🚫 Don't share with anyone
                                </p>
                            </div>
                        </div>
                        
                        <div style="background: #fff8dc; padding: 20px; border-radius: 6px; margin: 20px 0;">
                            <p style="color: #856404; font-size: 14px; margin: 0;">
                                ⚠️ <strong>Security Notice:</strong> If you didn't request this password reset, 
                                please ignore this email. Your account remains secure.
                            </p>
                        </div>
                        
                        <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee;">
                            <p style="color: #999; font-size: 12px;">
                                © 2025 Pulse Student Security Team. All rights reserved.
                            </p>
                        </div>
                    </div>
                    `
                };
                
                const info = await this.transporter.sendMail(mailOptions);
                console.log('✅ Password reset OTP email sent successfully to:', email);
                console.log('📧 Message ID:', info.messageId);
                return { success: true, messageId: info.messageId };
                
            } else {
                // Test mode - console logging
                console.log('\n📧 ===========================================');
                console.log('📧 PASSWORD RESET OTP EMAIL (TEST MODE)');
                console.log('📧 ===========================================');
                console.log(`📧 To: ${email}`);
                console.log(`📧 Subject: Password Reset OTP - Pulse Student`);
                console.log('📧 Content:');
                console.log(`📧 Hi ${name},`);
                console.log(`📧 You requested to reset your password for Pulse Student.`);
                console.log(`📧 Your OTP for password reset is:`);
                console.log(`📧`);
                console.log(`📧 🔢 OTP: ${otp}`);
                console.log(`📧`);
                console.log(`📧 This OTP will expire in 5 minutes.`);
                console.log(`📧 Please enter this OTP to proceed with password reset.`);
                console.log(`📧`);
                console.log(`📧 If you didn't request this, please ignore this email.`);
                console.log(`📧 Your account is still secure.`);
                console.log(`📧`);
                console.log(`📧 Best regards,`);
                console.log(`📧 Pulse Student Team`);
                console.log('📧 ===========================================\n');
                
                return { success: true, messageId: 'test-reset-' + Date.now() };
            }
        } catch (error) {
            console.error('❌ Error sending password reset OTP:', error.message);
            return { success: false, error: error.message };
        }
    }
    
    // Send welcome email after successful registration
    async sendWelcomeEmail(email, name) {
        try {
            console.log('\n📧 ===========================================');
            console.log('📧 WELCOME EMAIL (TEST MODE)');
            console.log('📧 ===========================================');
            console.log(`📧 To: ${email}`);
            console.log(`📧 Subject: Welcome to Pulse Student! 🎉`);
            console.log('📧 Content:');
            console.log(`📧 Hi ${name},`);
            console.log(`📧`);
            console.log(`📧 🎉 Congratulations! Your Pulse Student account has been successfully created and verified.`);
            console.log(`📧`);
            console.log(`📧 You can now:`);
            console.log(`📧 • 📝 Create and manage campus issues`);
            console.log(`📧 • 🎯 Join events and activities`);
            console.log(`📧 • 💬 Connect with fellow students`);
            console.log(`📧 • 📚 Access resources and materials`);
            console.log(`📧`);
            console.log(`📧 🚀 Get started: http://localhost:3001/`);
            console.log(`📧`);
            console.log(`📧 Thank you for joining our community!`);
            console.log(`📧`);
            console.log(`📧 Best regards,`);
            console.log(`📧 Pulse Student Team`);
            console.log('📧 ===========================================\n');
            
            return { success: true, messageId: 'test-welcome-' + Date.now() };
        } catch (error) {
            console.error('❌ Error sending welcome email:', error.message);
            return { success: false, error: error.message };
        }
    }
    
    // Validate OTP expiry (5 minutes)
    isOTPExpired(otpTimestamp) {
        if (!otpTimestamp) return true;
        const now = new Date();
        const otpTime = new Date(otpTimestamp);
        const diffMinutes = (now - otpTime) / (1000 * 60);
        return diffMinutes > 5; // 5 minutes expiry
    }
    
    // Get OTP expiry time (5 minutes from now)
    getOTPExpiry() {
        const now = new Date();
        return new Date(now.getTime() + 5 * 60 * 1000); // 5 minutes from now
    }
}

module.exports = new OTPService();