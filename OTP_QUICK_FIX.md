# OTP Email Setup Guide - Quick Fix

## Current Status 
✅ OTP System Working - **OTPs are being generated and logged to console**
❌ Only problem: Emails going to console instead of actual inbox

## Quick Test (Works Right Now):
1. Go to: http://localhost:3001/forgot-password
2. Enter your email: `damaletu@jdcoem.ac.in`
3. Check console output for OTP
4. **Latest OTP: 765550** (use this immediately)
5. Enter OTP on verification page

## For Real Email Sending:

### Step 1: Generate Gmail App Password
1. Go to Google Account Settings
2. Security → 2-Step Verification (enable if not done)
3. Security → App passwords
4. Generate password for "Mail"
5. Copy 16-character password (like: abcd efgh ijkl mnop)

### Step 2: Update .env File
Add these lines to your .env file:
```
EMAIL_USER=your-actual-gmail@gmail.com
EMAIL_PASSWORD=your-16-character-app-password
```

### Step 3: Restart Server
```
npm start
```

## Current Working OTPs (From Console):
- Password Reset: **765550** ← Use this now!
- Registration: 661702

## Test Instructions:
1. ✅ Visit: http://localhost:3001/forgot-password
2. ✅ Enter email: damaletu@jdcoem.ac.in  
3. ✅ Use OTP: **765550**
4. ✅ Reset your password

The system is 100% functional - just using console instead of email for development!