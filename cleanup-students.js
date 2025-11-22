const { pool } = require('./config/database');

async function deleteAllStudentAccounts() {
    try {
        console.log('🗑️ Starting to delete all student accounts...');
        
        // First, get all student users
        const [students] = await pool.execute(
            'SELECT id, name, email FROM users WHERE role = "student"'
        );
        
        console.log(`📊 Found ${students.length} student accounts:`);
        students.forEach(student => {
            console.log(`   - ${student.name} (${student.email}) - ID: ${student.id}`);
        });
        
        if (students.length === 0) {
            console.log('✅ No student accounts found to delete!');
            process.exit(0);
        }
        
        // Delete all posts created by students (will also cascade delete user_votes)
        const [deletedPosts] = await pool.execute(
            'DELETE FROM posts WHERE user_id IN (SELECT id FROM users WHERE role = "student")'
        );
        
        console.log(`🗑️ Deleted ${deletedPosts.affectedRows} posts created by students`);
        
        // Delete all student user accounts
        const [deletedUsers] = await pool.execute(
            'DELETE FROM users WHERE role = "student"'
        );
        
        console.log(`🗑️ Deleted ${deletedUsers.affectedRows} student accounts`);
        
        // Verify admin account still exists
        const [adminCheck] = await pool.execute(
            'SELECT id, name, email FROM users WHERE role = "admin"'
        );
        
        console.log('✅ Admin accounts remaining:');
        adminCheck.forEach(admin => {
            console.log(`   - ${admin.name} (${admin.email}) - ID: ${admin.id}`);
        });
        
        console.log('🎉 Student account cleanup completed successfully!');
        console.log('💡 You can now create fresh student accounts for testing');
        
        process.exit(0);
        
    } catch (error) {
        console.error('❌ Error deleting student accounts:', error);
        process.exit(1);
    }
}

// Run the cleanup
deleteAllStudentAccounts();