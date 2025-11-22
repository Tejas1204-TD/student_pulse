# 📱 REAL SMS SETUP GUIDE FOR PULSE STUDENT

## 🚀 How to Enable Real SMS OTP for Phone Numbers

### Option 1: Fast2SMS (Indian SMS Gateway) - RECOMMENDED
1. **Visit**: https://www.fast2sms.com/
2. **Register** with your mobile number
3. **Verify** your account via OTP
4. **Get Free Credits** (100 SMS free on signup)
5. **Copy API Key** from dashboard
6. **Update .env file**:
   ```
   SMS_ENABLED=true
   SMS_API_KEY=your_actual_fast2sms_api_key
   SMS_SENDER_ID=PULSE
   ```

### Option 2: MSG91 (Alternative)
1. **Visit**: https://msg91.com/
2. **Register** and verify account
3. **Get API Key** from dashboard
4. **Update SMS service** to use MSG91 API

### Option 3: TextLocal (UK/Global)
1. **Visit**: https://www.textlocal.in/
2. **Register** for Indian service
3. **Get API Key** and configure

## 🔧 Current Setup Status

### ✅ WORKING NOW:
- **Email OTP**: Real emails sent to `tejasdamale111@gmail.com`
- **Phone OTP**: Console display (Mock mode)
- **Database**: Connected and storing dual verification data
- **Dual Verification**: Both email + phone required

### 🛠️ TO ENABLE REAL SMS:
1. **Get Fast2SMS API Key** (2 minutes signup)
2. **Add to .env file**: `SMS_API_KEY=your_key_here`
3. **Restart server**
4. **Test registration** - Real SMS will be sent!

## 💡 Cost Information:
- **Fast2SMS**: ₹0.15 per SMS (100 free SMS on signup)
- **MSG91**: ₹0.20 per SMS (10 free SMS trial)
- **TextLocal**: ₹0.25 per SMS (20 free SMS trial)

## 📞 Phone Number Format:
- **Indian Numbers**: +91XXXXXXXXXX or XXXXXXXXXX
- **Auto-formatting**: System adds +91 if 10 digits
- **Validation**: Checks valid mobile number format

## 🔐 Security Features:
- **6-digit OTP**: Crypto-secure generation
- **5-minute expiry**: Automatic invalidation
- **Hash storage**: Secure OTP storage in database
- **Rate limiting**: Prevents spam (can be added)

## 🚀 Quick Start (2 minutes):
1. Go to https://www.fast2sms.com/
2. Register with phone number
3. Verify and get API key
4. Update .env: `SMS_API_KEY=your_key`
5. Restart server
6. Test registration - Real SMS sent! 🎉

---
**Current Status**: Email ✅ | SMS Mock Mode 📱 | Ready for Real SMS 🚀