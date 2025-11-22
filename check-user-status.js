const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkUserStatus() {
    try {
        const pool = mysql.createPool({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            waitForConnections: true,
            connectionLimit: 10,
            queueLimit: 0
        });

        console.log('🔍 Checking user status...');
        
        // Get all users and their verification status
        const [users] = await pool.execute('SELECT id, name, email, phone, registration_completed, email_verified, email_otp_verified FROM users WHERE role IS NULL OR role != "admin"');
        
        console.log('👥 Current users:');
        users.forEach(user => {
            console.log(`User: ${user.name} (${user.email}) - Phone: ${user.phone}`);
            console.log(`  - registration_completed: ${user.registration_completed}`);
            console.log(`  - email_verified: ${user.email_verified}`);
            console.log(`  - email_otp_verified: ${user.email_otp_verified}`);
            console.log('');
        });
        
        await pool.end();
        process.exit(0);
        
    } catch (error) {
        console.error('❌ Error checking users:', error.message);
        process.exit(1);
    }
}

checkUserStatus();