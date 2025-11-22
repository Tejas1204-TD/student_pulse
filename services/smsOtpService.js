const crypto = require('crypto');
const https = require('https');

// Real SMS Service using Indian SMS Gateway
class SMSOtpService {
    constructor() {
        // Check if real SMS should be enabled
        this.enableRealSMS = process.env.SMS_ENABLED === 'true';
        this.apiKey = process.env.SMS_API_KEY;
        this.senderId = process.env.SMS_SENDER_ID || 'PULSE';
        
        if (this.enableRealSMS && this.apiKey) {
            this.serviceName = 'Real SMS Service (Indian Gateway)';
            console.log(`📱 ${this.serviceName} initialized with API key`);
        } else {
            this.serviceName = 'Mock SMS Service';
            console.log(`📱 ${this.serviceName} initialized for phone OTP delivery`);
        }
    }

    // Generate 6-digit OTP
    generateOtp() {
        return crypto.randomInt(100000, 999999).toString();
    }

    // Send OTP via SMS (Real + Mock implementation)
    async sendOtpSms(phone, otp) {
        try {
            // Validate phone number format
            if (!this.validatePhoneNumber(phone)) {
                throw new Error('Invalid phone number format');
            }

            const message = `Your Pulse Student verification code is: ${otp}. Valid for 5 minutes. Don't share this code with anyone.`;
            
            // Try real SMS first if enabled
            if (this.enableRealSMS && this.apiKey) {
                try {
                    const result = await this.sendRealSMS(phone, message);
                    if (result.success) {
                        return result;
                    }
                } catch (smsError) {
                    console.warn('Real SMS failed, falling back to mock:', smsError.message);
                }
            }
            
            // Fallback to mock SMS
            console.log(`📱 SMS OTP Service - Sending OTP to ${phone}`);
            console.log(`📱 Message: ${message}`);
            
            // Simulate network delay
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            console.log(`✅ SMS OTP sent successfully to ${phone} (MOCK MODE - Check console for OTP)`);
            
            return {
                success: true,
                messageId: `sms_${Date.now()}_${Math.random().toString(36).substring(7)}`,
                phone: phone,
                message: 'OTP sent successfully (Mock mode - Check console)'
            };
            
        } catch (error) {
            console.error(`❌ SMS OTP send failed:`, error.message);
            throw new Error(`SMS delivery failed: ${error.message}`);
        }
    }
    
    // Send real SMS using Indian SMS gateway
    async sendRealSMS(phone, message) {
        return new Promise((resolve, reject) => {
            // Format phone number for Indian gateway
            let formattedPhone = phone.replace(/\D/g, '');
            if (formattedPhone.length === 10) {
                formattedPhone = '91' + formattedPhone;
            }
            
            // SMS Gateway API data (using Fast2SMS as example)
            const postData = JSON.stringify({
                route: 'otp',
                sender_id: this.senderId,
                message: message,
                language: 'english',
                flash: 0,
                numbers: formattedPhone
            });
            
            const options = {
                hostname: 'www.fast2sms.com',
                port: 443,
                path: '/dev/bulkV2',
                method: 'POST',
                headers: {
                    'Authorization': this.apiKey,
                    'Content-Type': 'application/json',
                    'Content-Length': Buffer.byteLength(postData)
                }
            };
            
            const req = https.request(options, (res) => {
                let data = '';
                
                res.on('data', (chunk) => {
                    data += chunk;
                });
                
                res.on('end', () => {
                    try {
                        const response = JSON.parse(data);
                        if (response.return === true) {
                            console.log(`✅ Real SMS sent successfully to ${phone}`);
                            resolve({
                                success: true,
                                messageId: response.request_id || 'real_sms_' + Date.now(),
                                phone: phone,
                                message: 'OTP sent successfully via SMS gateway'
                            });
                        } else {
                            reject(new Error(response.message || 'SMS gateway error'));
                        }
                    } catch (e) {
                        reject(new Error('Invalid SMS gateway response'));
                    }
                });
            });
            
            req.on('error', (error) => {
                reject(error);
            });
            
            req.write(postData);
            req.end();
        });
    }

    // Validate phone number format (basic validation)
    validatePhoneNumber(phone) {
        // Remove all non-digit characters
        const cleanPhone = phone.replace(/\D/g, '');
        
        // Check if it's 10 digits (Indian mobile) or 10+ digits (with country code)
        if (cleanPhone.length >= 10 && cleanPhone.length <= 15) {
            return true;
        }
        
        return false;
    }

    // Format phone number for display
    formatPhoneNumber(phone) {
        const cleanPhone = phone.replace(/\D/g, '');
        
        if (cleanPhone.length === 10) {
            // Indian format: +91 XXXXX XXXXX
            return `+91 ${cleanPhone.substring(0, 5)} ${cleanPhone.substring(5)}`;
        } else if (cleanPhone.length > 10) {
            // International format with country code
            return `+${cleanPhone}`;
        }
        
        return phone;
    }

    // Verify OTP
    verifyOtp(providedOtp, storedOtpHash) {
        try {
            const providedHash = crypto.createHash('sha256').update(providedOtp).digest('hex');
            return providedHash === storedOtpHash;
        } catch (error) {
            console.error('OTP verification error:', error);
            return false;
        }
    }

    // Check if OTP is expired
    isOtpExpired(otpExpires) {
        if (!otpExpires) return true;
        return new Date() > new Date(otpExpires);
    }

    // Hash OTP for storage
    hashOtp(otp) {
        return crypto.createHash('sha256').update(otp).digest('hex');
    }
}

// For production, use Twilio SMS service
class TwilioSMSService extends SMSOtpService {
    constructor() {
        super();
        this.serviceName = 'Twilio SMS Service';
        
        // Uncomment and configure for production
        /*
        const twilio = require('twilio');
        this.accountSid = process.env.TWILIO_ACCOUNT_SID;
        this.authToken = process.env.TWILIO_AUTH_TOKEN;
        this.fromNumber = process.env.TWILIO_PHONE_NUMBER;
        
        if (!this.accountSid || !this.authToken || !this.fromNumber) {
            console.warn('⚠️  Twilio credentials not configured, falling back to mock SMS');
            return;
        }
        
        this.client = twilio(this.accountSid, this.authToken);
        console.log('✅ Twilio SMS service configured');
        */
    }

    async sendOtpSms(phone, otp) {
        try {
            // For production Twilio implementation:
            /*
            const message = await this.client.messages.create({
                body: `Your Pulse Student verification code is: ${otp}. Valid for 5 minutes. Don't share this code.`,
                from: this.fromNumber,
                to: phone
            });
            
            console.log(`✅ SMS sent via Twilio: ${message.sid}`);
            return {
                success: true,
                messageId: message.sid,
                phone: phone,
                message: 'OTP sent successfully via Twilio'
            };
            */
            
            // Fallback to mock for now
            return await super.sendOtpSms(phone, otp);
            
        } catch (error) {
            console.error('Twilio SMS error:', error);
            // Fallback to mock service
            return await super.sendOtpSms(phone, otp);
        }
    }
}

// Export based on environment
const smsService = process.env.NODE_ENV === 'production' && process.env.TWILIO_ACCOUNT_SID 
    ? new TwilioSMSService()
    : new SMSOtpService();

module.exports = smsService;