# Gmail App Password Setup Guide

## Step 1: Gmail 2-Factor Authentication Enable करें
1. Gmail account में जाएं
2. Google Account Settings > Security
3. 2-Step Verification enable करें (अगर नहीं है तो)

## Step 2: App Password Generate करें  
1. Google Account Settings > Security
2. "App passwords" पर click करें
3. Select app: "Mail" 
4. Select device: "Other" और name दें "Pulse Student"
5. Generate button दबाएं
6. 16-character password copy करें (जैसे: abcd efgh ijkl mnop)

## Step 3: नीचे दी गई values .env में add करें
```
EMAIL_USER=your-gmail@gmail.com
EMAIL_PASSWORD=your-16-character-app-password
```

## Important Notes:
- Regular Gmail password नहीं, App Password use करें
- App Password में spaces हो सकते हैं, वो OK है
- 2-Factor Authentication must होना चाहिए

## After Setup:
- Server restart करें
- Real emails भेजे जाएंगे आपके Gmail पर
- Console में logs भी दिखेंगे confirmation के लिए