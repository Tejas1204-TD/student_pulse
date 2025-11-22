// Test script to add sample admin remarks for testing
const mysql = require('mysql2/promise');
require('dotenv').config();

async function addSampleAdminRemarks() {
    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
            database: process.env.DB_NAME || 'campus_issue'
        });
        
        console.log('✅ Connected to database');
        
        // First, let's see what posts exist
        const [posts] = await connection.execute('SELECT id, title, status, admin_notes FROM posts LIMIT 5');
        console.log('\n📋 Current posts:');
        posts.forEach(post => {
            console.log(`ID: ${post.id} | Title: ${post.title} | Status: ${post.status || 'null'} | Admin Notes: ${post.admin_notes || 'null'}`);
        });
        
        if (posts.length > 0) {
            // Update first post with resolved status and admin solution
            await connection.execute(
                'UPDATE posts SET status = ?, admin_notes = ?, admin_updated_at = NOW() WHERE id = ?',
                ['resolved', 'This issue has been resolved! We have fixed the WiFi connectivity problem in the library. The network has been upgraded and should now provide stable internet access to all students.', posts[0].id]
            );
            console.log(`✅ Updated post ${posts[0].id} with RESOLVED status and solution`);
            
            // If there's a second post, update it with in-progress status
            if (posts.length > 1) {
                await connection.execute(
                    'UPDATE posts SET status = ?, admin_notes = ?, admin_updated_at = NOW() WHERE id = ?',
                    ['in-progress', 'We are currently working on this issue. Our technical team is investigating the problem and we expect to have a resolution within 2-3 business days. Thank you for your patience!', posts[1].id]
                );
                console.log(`✅ Updated post ${posts[1].id} with IN-PROGRESS status and update`);
            }
        } else {
            // Create a sample post with admin remarks
            await connection.execute(`
                INSERT INTO posts (title, description, category, priority, status, admin_notes, author_id, created_at, admin_updated_at) 
                VALUES (?, ?, ?, ?, ?, ?, 1, NOW(), NOW())
            `, [
                'Sample Issue - Library WiFi Problem',
                'The WiFi in the main library keeps disconnecting every 10 minutes. This makes it very difficult to study and research online. Many students are facing this problem.',
                'Infrastructure',
                'high',
                'resolved',
                'RESOLVED: We have successfully upgraded the WiFi infrastructure in the library. New high-speed routers have been installed and the network capacity has been increased. Students should now experience stable and fast internet connectivity throughout the library premises.'
            ]);
            console.log('✅ Created sample post with admin solution');
            
            // Create another sample post
            await connection.execute(`
                INSERT INTO posts (title, description, category, priority, status, admin_notes, author_id, created_at, admin_updated_at) 
                VALUES (?, ?, ?, ?, ?, ?, 1, NOW(), NOW())
            `, [
                'Cafeteria Food Quality Issue',
                'The food quality in the main cafeteria has deteriorated recently. Many students have complained about hygiene issues and taste problems.',
                'Food Services',
                'medium',
                'in-progress',
                'UNDER REVIEW: We have received multiple complaints regarding cafeteria food quality. Our management team is currently conducting a thorough review with the food service provider. We are implementing new quality control measures and expect improvements within the next week.'
            ]);
            console.log('✅ Created second sample post with admin update');
        }
        
        // Show updated posts
        const [updatedPosts] = await connection.execute('SELECT id, title, status, admin_notes FROM posts LIMIT 5');
        console.log('\n📋 Updated posts:');
        updatedPosts.forEach(post => {
            console.log(`ID: ${post.id} | Title: ${post.title}`);
            console.log(`Status: ${post.status || 'null'}`);
            console.log(`Admin Notes: ${post.admin_notes ? post.admin_notes.substring(0, 100) + '...' : 'null'}`);
            console.log('---');
        });
        
        await connection.end();
        console.log('✅ Database connection closed');
        
    } catch (error) {
        console.error('❌ Error:', error.message);
    }
}

addSampleAdminRemarks();