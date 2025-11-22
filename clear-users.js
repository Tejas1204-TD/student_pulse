const mysql = require('mysql2/promise');
require('dotenv').config();

async function clearUsers() {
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

        console.log('🗑️ Clearing users table (keeping admin users)...');
        
        // Delete all non-admin users
        const [result] = await pool.execute("DELETE FROM users WHERE role != 'admin' OR role IS NULL");
        console.log(`🗑️ Deleted ${result.affectedRows} non-admin users`);
        
        // Reset auto increment to 1
        await pool.execute('ALTER TABLE users AUTO_INCREMENT = 1');
        
        // Show remaining users
        const [remainingUsers] = await pool.execute('SELECT id, name, email, role FROM users');
        console.log('👥 Remaining users:', remainingUsers);
        
        console.log('✅ Users table cleared successfully!');
        
        await pool.end();
        process.exit(0);
        
    } catch (error) {
        console.error('❌ Error clearing users:', error.message);
        process.exit(1);
    }
}

clearUsers();