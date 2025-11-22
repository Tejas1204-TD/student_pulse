const nodemailer = require('nodemailer');
const crypto = require('crypto');

class GmailOTPService {
    constructor() {
        this.setupGmailTransporter();
    }
    
    async setupGmailTransporter() {
        try {
            this.transporter = nodemailer.createTransport({
                service: 'gmail',
                auth: {
                    user: process.env.EMAIL_USER,
                    pass: process.env.EMAIL_PASS
                }
            });
            
            // Verify Gmail connection
            await this.transporter.verify();
            console.log('✅ Mailer is ready');
            console.log('📧 Gmail SMTP configured successfully');
            this.isReady = true;
        } catch (error) {
            console.error('❌ Gmail SMTP setup failed:', error.message);
            this.isReady = false;
        }
    }
    
    // Generate 6-digit OTP
    generateOtp() {
        return Math.floor(100000 + Math.random() * 900000).toString();
    }
    
    // Hash OTP using SHA-256
    hashOtp(otp) {
        return crypto.createHash('sha256').update(otp).digest('hex');
    }
    
    // Get OTP expiry (5 minutes from now)
    getOtpExpiry() {
        return new Date(Date.now() + 5 * 60 * 1000);
    }
    
    // Send OTP email via Gmail
    async sendOtpEmail(email, name, otp) {
        try {
            if (!this.isReady) {
                throw new Error('Gmail transporter not ready');
            }
            
            const mailOptions = {
                from: `"Pulse Student Security" <${process.env.EMAIL_USER}>`,
                to: email,
                subject: '🔐 Password Reset OTP - Pulse Student',
                html: `
                <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #f8f9fa;">
                    <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 20px; text-align: center;">
                        <h1 style="color: white; margin: 0; font-size: 24px;">🔐 Pulse Student</h1>
                        <p style="color: #f8f9fa; margin: 5px 0 0 0;">Password Reset Request</p>
                    </div>
                    
                    <div style="background: white; padding: 40px; border-radius: 0 0 10px 10px;">
                        <h2 style="color: #333; margin-bottom: 20px;">Hi ${name}! 👋</h2>
                        
                        <p style="color: #666; font-size: 16px; line-height: 1.5; margin-bottom: 30px;">
                            You requested to reset your password for your Pulse Student account. 
                            Use the OTP below to proceed with your password reset.
                        </p>
                        
                        <div style="background: #f8f9fa; border-left: 4px solid #667eea; padding: 20px; margin: 30px 0;">
                            <p style="margin: 0 0 15px 0; color: #333; font-size: 14px; font-weight: bold;">
                                Your One-Time Password (OTP):
                            </p>
                            <div style="background: #667eea; color: white; padding: 20px; border-radius: 8px; text-align: center; font-size: 32px; font-weight: bold; letter-spacing: 8px; margin: 15px 0;">
                                ${otp}
                            </div>
                            <p style="margin: 15px 0 0 0; color: #666; font-size: 14px;">
                                ⏰ This OTP will expire in <strong>5 minutes</strong><br>
                                🔒 Keep this code confidential and don't share it with anyone
                            </p>
                        </div>
                        
                        <div style="background: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin: 20px 0;">
                            <p style="margin: 0; color: #856404; font-size: 14px;">
                                ⚠️ <strong>Security Notice:</strong> If you didn't request this password reset, 
                                please ignore this email. Your account remains secure.
                            </p>
                        </div>
                        
                        <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee;">
                            <p style="color: #999; font-size: 12px; margin: 0;">
                                © 2025 Pulse Student. All rights reserved.<br>
                                This is an automated email, please do not reply.
                            </p>
                        </div>
                    </div>
                </div>
                `
            };
            
            const info = await this.transporter.sendMail(mailOptions);
            console.log(`📧 OTP email sent successfully to ${email}`);
            console.log(`📬 Message ID: ${info.messageId}`);
            
            return { success: true, messageId: info.messageId };
            
        } catch (error) {
            console.error('❌ Failed to send OTP email:', error.message);
            return { success: false, error: error.message };
        }
    }
    
    // Verify OTP hash
    verifyOtp(inputOtp, storedOtpHash) {
        const inputOtpHash = this.hashOtp(inputOtp);
        return inputOtpHash === storedOtpHash;
    }
    
    // Check if OTP is expired
    isOtpExpired(expiryTime) {
        return new Date() > new Date(expiryTime);
    }
}

module.exports = new GmailOTPService();