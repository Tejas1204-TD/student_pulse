const mysql = require('mysql2/promise');
require('dotenv').config();

async function clearAllUsers() {
    let connection;
    
    try {
        console.log('🗑️  Starting to clear all users from database...');
        
        // Create database connection
        connection = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
            database: process.env.DB_NAME || 'campus_issue'
        });
        
        console.log('✅ Connected to database');
        
        // Get current user count
        const [countResult] = await connection.execute('SELECT COUNT(*) as total FROM users');
        const userCount = countResult[0].total;
        
        console.log(`📊 Found ${userCount} users in database`);
        
        if (userCount === 0) {
            console.log('📭 No users to delete. Database is already clean!');
            return;
        }
        
        // Show current users before deletion
        const [users] = await connection.execute('SELECT id, name, email, phone, registration_completed, email_verified FROM users');
        
        console.log('\n👥 Current users in database:');
        console.table(users);
        
        // Delete all users
        const [result] = await connection.execute('DELETE FROM users');
        
        console.log(`\n🗑️  Successfully deleted ${result.affectedRows} users!`);
        
        // Reset auto increment
        await connection.execute('ALTER TABLE users AUTO_INCREMENT = 1');
        console.log('🔄 Reset user ID counter to 1');
        
        // Verify deletion
        const [verifyResult] = await connection.execute('SELECT COUNT(*) as remaining FROM users');
        console.log(`✅ Verification: ${verifyResult[0].remaining} users remaining`);
        
        console.log('\n🎉 All users cleared successfully!');
        console.log('💡 You can now start fresh with user registration');
        
    } catch (error) {
        console.error('❌ Error clearing users:', error.message);
    } finally {
        if (connection) {
            await connection.end();
            console.log('🔌 Database connection closed');
        }
    }
}

clearAllUsers();