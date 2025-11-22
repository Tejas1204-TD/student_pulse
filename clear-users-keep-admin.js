const mysql = require('mysql2/promise');
require('dotenv').config();

async function clearUsersExceptAdmin() {
    let connection;
    
    try {
        console.log('🗑️  Starting to clear users (keeping admin safe)...');
        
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
        const totalUsers = countResult[0].total;
        
        console.log(`📊 Found ${totalUsers} total users in database`);
        
        // Check for admin users (role = 'admin' or email contains 'admin')
        const [adminUsers] = await connection.execute(`
            SELECT id, name, email, role 
            FROM users 
            WHERE role = 'admin' OR email LIKE '%admin%' OR name LIKE '%admin%'
        `);
        
        console.log('\n👑 Admin users found (will be preserved):');
        if (adminUsers.length > 0) {
            console.table(adminUsers);
        } else {
            console.log('⚠️  No admin users found in database');
        }
        
        // Show regular users that will be deleted
        const [regularUsers] = await connection.execute(`
            SELECT id, name, email, phone, registration_completed, email_verified 
            FROM users 
            WHERE role != 'admin' AND email NOT LIKE '%admin%' AND name NOT LIKE '%admin%'
        `);
        
        console.log('\n👥 Regular users (will be deleted):');
        if (regularUsers.length > 0) {
            console.table(regularUsers);
            
            // Delete regular users only
            const [result] = await connection.execute(`
                DELETE FROM users 
                WHERE role != 'admin' AND email NOT LIKE '%admin%' AND name NOT LIKE '%admin%'
            `);
            
            console.log(`\n🗑️  Successfully deleted ${result.affectedRows} regular users!`);
        } else {
            console.log('📭 No regular users to delete');
        }
        
        // Final count verification
        const [finalCount] = await connection.execute('SELECT COUNT(*) as remaining FROM users');
        const [finalAdminCount] = await connection.execute(`
            SELECT COUNT(*) as admin_count 
            FROM users 
            WHERE role = 'admin' OR email LIKE '%admin%' OR name LIKE '%admin%'
        `);
        
        console.log(`\n✅ Final verification:`);
        console.log(`   Total users remaining: ${finalCount[0].remaining}`);
        console.log(`   Admin users preserved: ${finalAdminCount[0].admin_count}`);
        
        console.log('\n🎉 User cleanup completed successfully!');
        console.log('👑 Admin users are safe and preserved');
        console.log('💡 Regular users cleared - ready for fresh registrations');
        
    } catch (error) {
        console.error('❌ Error during user cleanup:', error.message);
    } finally {
        if (connection) {
            await connection.end();
            console.log('🔌 Database connection closed');
        }
    }
}

clearUsersExceptAdmin();