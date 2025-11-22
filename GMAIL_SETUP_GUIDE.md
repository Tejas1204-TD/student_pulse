# Gmail Setup Guide for Real Email Sending

## Current Status
Your application is running in **TEST MODE** - emails are logged to console instead of being sent.

## To Enable Real Email Sending:

### Step 1: Enable 2-Factor Authentication on Gmail
1. Go to your Google Account settings
2. Go to Security tab
3. Enable 2-Step Verification if not already enabled

### Step 2: Generate App Password
1. Go to Google Account Settings > Security
2. Under "Signing in to Google", click "App passwords"
3. Select "Mail" and your device
4. Copy the generated 16-character password

### Step 3: Update .env File
Replace these lines in your .env file:
```
EMAIL_USER=your-actual-email@gmail.com
EMAIL_PASSWORD=your-16-character-app-password
```

### Example:
```
EMAIL_USER=student@gmail.com
EMAIL_PASSWORD=abcd efgh ijkl mnop
```

### Step 4: Restart Server
After updating .env, restart your server:
```
npm start
```

## Testing in Current TEST MODE

You can test the forgot password feature right now:

1. Visit: http://localhost:3001/forgot-password
2. Enter any registered email
3. Check the console output for the reset link
4. Copy the link and paste in browser to test

## What Happens After Real Email Setup

Once you add real credentials:
- ✅ Password reset emails will be sent to actual email addresses
- ✅ Email verification will work for new registrations
- ✅ Welcome emails will be sent to new users
- ✅ All email templates are professional and ready

## Current Features Working in TEST MODE:
- ✅ Password reset functionality
- ✅ Email verification system
- ✅ Professional email templates
- ✅ Secure token generation
- ✅ All links and forms working

The only difference is emails appear in console instead of inbox.