const nodemailer = require('nodemailer');

// Test Gmail SMTP delivery
async function testEmailDelivery() {
    console.log('🧪 Testing Gmail SMTP Email Delivery...');
    
    const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
            user: 'tejasdamale111@gmail.com',
            pass: 'edpu vgif bocc vccw'
        }
    });
    
    try {
        // Verify connection
        console.log('🔗 Verifying Gmail SMTP connection...');
        await transporter.verify();
        console.log('✅ Gmail SMTP connection successful!');
        
        // Send test email
        console.log('📧 Sending test email to yuvi7767055408@gmail.com...');
        
        const mailOptions = {
            from: 'tejasdamale111@gmail.com',
            to: 'yuvi7767055408@gmail.com',
            subject: 'TEST: OTP Verification - Pulse Student',
            html: `
                <div style="font-family: Arial, sans-serif; padding: 20px;">
                    <h2 style="color: #4CAF50;">🎉 Email Delivery Test</h2>
                    <p>If you receive this email, then Gmail SMTP is working perfectly!</p>
                    <h3 style="background: #f0f0f0; padding: 10px;">Test OTP: <strong>123456</strong></h3>
                    <p>This confirms that OTP emails should be delivered successfully.</p>
                    <small>From: Pulse Student System</small>
                </div>
            `
        };
        
        const result = await transporter.sendMail(mailOptions);
        
        console.log('✅ Email sent successfully!');
        console.log('📋 Server Response:', result.response);
        console.log('💌 Message ID:', result.messageId);
        console.log('📨 Accepted Recipients:', result.accepted);
        console.log('❌ Rejected Recipients:', result.rejected);
        
    } catch (error) {
        console.log('❌ Email delivery failed:');
        console.log('Error message:', error.message);
        console.log('Error code:', error.code);
    }
}

testEmailDelivery();