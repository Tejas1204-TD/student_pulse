# 🔧 Gmail App Password Setup - Step by Step

## 📧 आपका Gmail: tejasdamale111@gmail.com

### Step 1: 2-Factor Authentication Enable करें
1. Gmail खोलें और अपनी profile picture पर click करें
2. "Google Account" पर click करें  
3. Left side में "Security" पर जाएं
4. "2-Step Verification" को ON करें (अगर OFF है तो)

### Step 2: App Password Generate करें
1. Security page पर ही "App passwords" search करें
2. या direct link: https://myaccount.google.com/apppasswords
3. "Select app" में "Mail" choose करें
4. "Select device" में "Other" choose करें 
5. Name में type करें: "Pulse Student App"
6. "Generate" button दबाएं

### Step 3: Password Copy करें
- 16-character password मिलेगा (जैसे: abcd efgh ijkl mnop)
- यह password copy कर लें

### Step 4: .env File Update करें
अपनी .env file में यह lines update करें:

```
EMAIL_USER=tejasdamale111@gmail.com
EMAIL_PASSWORD=your-copied-16-character-password
```

### Step 5: Server Restart करें
Terminal में:
```
npm start
```

## ✅ सफल होने पर आपको यह दिखेगा:
```
📧 OTP Service initialized with REAL EMAIL sending
📫 Emails will be sent to actual Gmail addresses
✅ OTP Email service is ready to send real emails
```

## 🚨 Important Notes:
- Regular Gmail password नहीं, App Password ही use करें
- App Password में spaces हो सकते हैं, उन्हें भी copy करें
- 2-Factor Authentication जरूरी है
- Password को secret रखें

## 🧪 Test करने के लिए:
1. http://localhost:3001/forgot-password पर जाएं
2. अपना email enter करें: tejasdamale111@gmail.com
3. Gmail inbox check करें - real OTP आ जाएगा!

## 🔥 अगर Problem हो तो:
- Gmail में "Less secure app access" disable करें (सिर्फ App Password use करें)
- Antivirus/Firewall check करें
- Internet connection stable रखें