# 📧 Email Configuration Guide for Pulse Student

## 🚀 Quick Setup for Gmail

### Step 1: Enable 2-Factor Authentication
1. Go to [Google Account](https://myaccount.google.com/)
2. Click on "Security" 
3. Enable "2-Step Verification"

### Step 2: Generate App Password
1. In Security settings, click "App passwords"
2. Select "Mail" as the app
3. Copy the generated 16-character password

### Step 3: Update .env File
```env
# Replace these with your actual credentials
EMAIL_USER=your-actual-email@gmail.com
EMAIL_PASSWORD=your-16-character-app-password
BASE_URL=http://localhost:3001
```

## 🧪 Test Mode (Current)
- All email functions work in simulation mode
- Reset and verification links are logged to console
- No actual emails are sent
- Perfect for development and testing

## ✅ Production Mode
- Real emails sent via Gmail SMTP
- Professional HTML templates
- Automatic retry on failures
- Full email delivery confirmation

## 🔗 Email Links (Test Mode)
When you use forgot password or register, check the console output for:
- 📧 [TEST MODE] Password reset email would be sent to: user@email.com
- 🔗 Reset link: http://localhost:3001/reset-password?token=abc123
- Copy the link from console and paste in browser to test

## 🛡️ Security Features
- ✅ Secure token generation (crypto.randomBytes)
- ✅ Time-limited tokens (1 hour for reset, 24 hours for verification)
- ✅ One-time use tokens
- ✅ Rate limiting protection
- ✅ Password strength validation

## 📱 Supported Email Features
- ✅ Email verification after registration
- ✅ Password reset with secure tokens
- ✅ Welcome emails after verification
- ✅ Resend verification functionality
- ✅ Beautiful responsive email templates

## 🎯 Testing Instructions
1. Go to http://localhost:3001/forgot-password
2. Enter any existing user email (like admin@college.edu)
3. Check console output for reset link
4. Copy the link and open in browser
5. Enter new password and test reset functionality

Happy coding! 🚀