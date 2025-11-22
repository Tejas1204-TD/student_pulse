const nodemailer = require('nodemailer');
const crypto = require('crypto');

class SimpleOTPService {
    constructor() {
        // Try to use Gmail first, then fallback to console
        this.setupEmailService();
    }
    
    async setupEmailService() {
        try {
            // Gmail configuration with real app password
            this.transporter = nodemailer.createTransport({
                service: 'gmail',
                auth: {
                    user: 'tejasdamale111@gmail.com',
                    pass: 'edpu vgif bocc vccw' // Real app password for sending emails
                }
            });
            
            // Test connection
            await this.transporter.verify();
            console.log('📧 Gmail connected successfully!');
            this.useRealEmail = true;
        } catch (error) {
            console.log('📧 Gmail connection failed:', error.message);
            console.log('📧 Falling back to console mode');
            this.useRealEmail = false;
        }
    }
    
    // Generate 6-digit OTP
    generateOTP() {
        return Math.floor(100000 + Math.random() * 900000).toString();
    }
    
    // Send OTP for registration
    async sendRegistrationOTP(email, name, otp) {
        console.log(`\n🎉 Registration OTP for ${email}: ${otp}\n`);
        
        if (this.useRealEmail) {
            try {
                const result = await this.transporter.sendMail({
                    from: 'tejasdamale111@gmail.com',
                    to: email,
                    subject: '📱 Verify Your Account - Pulse Student',
                    html: `
                    <div style="font-family: Arial; padding: 20px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);">
                        <div style="background: white; padding: 30px; border-radius: 15px; max-width: 500px; margin: 0 auto; box-shadow: 0 10px 30px rgba(0,0,0,0.1);">
                            <div style="text-align: center; margin-bottom: 30px;">
                                <h1 style="color: #2d3748; margin-bottom: 10px;">🎉 Welcome to Pulse Student!</h1>
                                <p style="color: #718096; font-size: 16px;">Verify your email to complete registration</p>
                            </div>
                            <div style="background: #f7fafc; padding: 25px; border-radius: 12px; text-align: center; margin: 25px 0;">
                                <p style="color: #4a5568; margin-bottom: 15px; font-size: 16px;">Your verification code is:</p>
                                <div style="font-size: 36px; font-weight: bold; color: #667eea; letter-spacing: 8px; margin: 15px 0;">${otp}</div>
                                <p style="color: #718096; font-size: 14px;">Valid for 5 minutes</p>
                            </div>
                            <div style="color: #718096; font-size: 14px; line-height: 1.6;">
                                <p><strong>Hi ${name},</strong></p>
                                <p>Thank you for joining Pulse Student! Please use the above verification code to complete your registration.</p>
                                <p><strong>⚠️ Security Note:</strong> Never share this code with anyone. Our team will never ask for your OTP.</p>
                            </div>
                            <div style="margin-top: 30px; text-align: center; color: #a0aec0; font-size: 12px;">
                                <p>© 2025 Pulse Student. All rights reserved.</p>
                            </div>
                        </div>
                    </div>
                    `
                });
                
                console.log(`✅ Registration OTP email sent successfully to ${email}`);
                console.log(`📧 Message ID: ${result.messageId}`);
                console.log(`📋 Server Response: ${result.response}`);
                
                return { success: true, message: 'Registration OTP sent to email' };
            } catch (error) {
                console.error('❌ Email send failed:', error);
                return { success: false, error: error.message };
            }
        }
        
        return { success: true, message: 'Registration OTP displayed in console' };
    }

    // Send OTP for password reset
    async sendPasswordResetOTP(email, name, otp) {
        console.log(`\n🔥 Password Reset OTP for ${email}: ${otp}\n`);
        
        if (this.useRealEmail) {
            try {
                await this.transporter.sendMail({
                    from: 'tejasdamale111@gmail.com',
                    to: email,
                    subject: 'Password Reset OTP - Pulse Student',
                    html: `
                    <div style="font-family: Arial; padding: 20px; background: #f5f5f5;">
                        <div style="background: white; padding: 30px; border-radius: 10px; max-width: 500px; margin: 0 auto;">
                            <h2 style="color: #e74c3c;">🔐 Password Reset OTP</h2>
                            <p>Hi ${name},</p>
                            <p>Your OTP for password reset is:</p>
                            <div style="background: #e74c3c; color: white; padding: 15px; text-align: center; font-size: 24px; font-weight: bold; border-radius: 5px; margin: 20px 0;">
                                ${otp}
                            </div>
                            <p>This OTP will expire in 5 minutes.</p>
                            <p>Thanks,<br>Pulse Student Team</p>
                        </div>
                    </div>
                    `
                });
                console.log('✅ Email sent to Gmail successfully!');
            } catch (emailError) {
                console.log('❌ Gmail send failed, OTP shown in console above');
            }
        }
        
        return { success: true, messageId: 'otp-' + Date.now() };
    }
    
    // Hash OTP for storage (to match smsOtpService interface)
    hashOTP(otp) {
        return crypto.createHash('sha256').update(otp).digest('hex');
    }
    
    // Verify OTP (to match smsOtpService interface)
    verifyOTP(providedOtp, storedOtpHash) {
        try {
            const providedHash = crypto.createHash('sha256').update(providedOtp).digest('hex');
            return providedHash === storedOtpHash;
        } catch (error) {
            return false;
        }
    }
    
    // OTP expiry check (5 minutes)
    isOTPExpired(otpTimestamp) {
        if (!otpTimestamp) return true;
        const now = new Date();
        const otpTime = new Date(otpTimestamp);
        const diffMinutes = (now - otpTime) / (1000 * 60);
        return diffMinutes > 5;
    }
    
    // Get OTP expiry time
    getOTPExpiry() {
        const now = new Date();
        return new Date(now.getTime() + 5 * 60 * 1000);
    }
}

module.exports = new SimpleOTPService();