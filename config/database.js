const mysql = require('mysql2/promise');
require('dotenv').config();

// Database configuration
const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'campus_issue',
    port: process.env.DB_PORT || 3306,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
};

// Create connection pool
const pool = mysql.createPool(dbConfig);

// Test database connection
async function testConnection() {
    try {
        const connection = await pool.getConnection();
        console.log('✅ Database connected successfully');
        connection.release();
        return true;
    } catch (error) {
        console.error('❌ Database connection failed:', error.message);
        return false;
    }
}

// Initialize database and create tables if they don't exist
async function initializeDatabase() {
    try {
        // Create database if it doesn't exist
        const tempPool = mysql.createPool({
            ...dbConfig,
            database: undefined // Connect without specifying database
        });
        
        await tempPool.execute(`CREATE DATABASE IF NOT EXISTS ${dbConfig.database}`);
        await tempPool.end();
        
        console.log(`✅ Database '${dbConfig.database}' ensured to exist`);
        
        // Test connection with the actual database
        const connected = await testConnection();
        if (!connected) {
            return false;
        }
        
        // Create users table
        await createUsersTable();
        
        // Create posts table
        await createPostsTable();
        
        // Create events table
        await createEventsTable();
        
        // Create user votes table
        await createUserVotesTable();
        
        // Create notifications table
        await createNotificationsTable();
        
        // Create resources table
        await createResourcesTable();
        
        // Create comments table
        await createCommentsTable();
        
        return true;
    } catch (error) {
        console.error('❌ Database initialization failed:', error.message);
        console.error('💡 Common solutions:');
        console.error('   • Make sure MySQL/MariaDB is installed and running');
        console.error('   • Check if the database credentials in .env are correct');
        console.error('   • Ensure the database user has proper permissions');
        return false;
    }
}

// Create users table
async function createUsersTable() {
    try {
        const createUsersQuery = `
            CREATE TABLE IF NOT EXISTS users (
                id INT PRIMARY KEY AUTO_INCREMENT,
                name VARCHAR(100) NOT NULL,
                email VARCHAR(100) UNIQUE NOT NULL,
                phone VARCHAR(15) UNIQUE,
                password VARCHAR(255) NOT NULL,
                branch VARCHAR(50) NOT NULL,
                year INT NOT NULL,
                role ENUM('student', 'admin') DEFAULT 'student',
                email_verified BOOLEAN DEFAULT FALSE,
                phone_verified BOOLEAN DEFAULT FALSE,
                verification_token VARCHAR(255),
                reset_token VARCHAR(255),
                reset_token_expires TIMESTAMP NULL,
                email_otp_code VARCHAR(255),
                phone_otp_code VARCHAR(255),
                email_otp_expires TIMESTAMP NULL,
                phone_otp_expires TIMESTAMP NULL,
                email_otp_verified BOOLEAN DEFAULT FALSE,
                phone_otp_verified BOOLEAN DEFAULT FALSE,
                otp_type ENUM('registration', 'reset_password') NULL,
                registration_completed BOOLEAN DEFAULT FALSE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )
        `;
        
        await pool.execute(createUsersQuery);
        console.log('✅ Users table ensured to exist');
        
        // Add new columns to existing users table if they don't exist
        await addEmailVerificationColumns();
        
        // Create default admin user if doesn't exist
        await createDefaultAdmin();
    } catch (error) {
        console.error('❌ Error creating users table:', error.message);
    }
}

// Add email verification columns to existing users table
async function addEmailVerificationColumns() {
    try {
        // Check if columns exist and add them if they don't
        const columns = [
            { name: 'phone', definition: 'VARCHAR(15) UNIQUE' },
            { name: 'email_verified', definition: 'BOOLEAN DEFAULT FALSE' },
            { name: 'phone_verified', definition: 'BOOLEAN DEFAULT FALSE' },
            { name: 'verification_token', definition: 'VARCHAR(255)' },
            { name: 'reset_token', definition: 'VARCHAR(255)' },
            { name: 'reset_token_expires', definition: 'TIMESTAMP NULL' },
            { name: 'email_otp_code', definition: 'VARCHAR(255)' },
            { name: 'phone_otp_code', definition: 'VARCHAR(255)' },
            { name: 'email_otp_expires', definition: 'TIMESTAMP NULL' },
            { name: 'phone_otp_expires', definition: 'TIMESTAMP NULL' },
            { name: 'email_otp_verified', definition: 'BOOLEAN DEFAULT FALSE' },
            { name: 'phone_otp_verified', definition: 'BOOLEAN DEFAULT FALSE' },
            { name: 'otp_type', definition: 'ENUM("registration", "reset_password") NULL' },
            { name: 'registration_completed', definition: 'BOOLEAN DEFAULT FALSE' }
        ];
        
        for (const column of columns) {
            try {
                await pool.execute(`ALTER TABLE users ADD COLUMN ${column.name} ${column.definition}`);
                console.log(`✅ Added column ${column.name} to users table`);
            } catch (error) {
                // Column probably already exists, which is fine
                if (!error.message.includes('Duplicate column name')) {
                    console.log(`ℹ️  Column ${column.name} already exists or error:`, error.message);
                }
            }
        }
        
        // Modify existing columns for dual OTP system
        try {
            await pool.execute(`ALTER TABLE users MODIFY COLUMN email_otp_code VARCHAR(255)`);
            console.log('✅ Modified email_otp_code column to VARCHAR(255)');
        } catch (error) {
            console.log('ℹ️  email_otp_code column modification:', error.message);
        }
        
        try {
            await pool.execute(`ALTER TABLE users MODIFY COLUMN phone_otp_code VARCHAR(255)`);
            console.log('✅ Modified phone_otp_code column to VARCHAR(255)');
        } catch (error) {
            console.log('ℹ️  phone_otp_code column modification:', error.message);
        }

        // Set admin users as verified by default
        await pool.execute(`UPDATE users SET email_verified = TRUE WHERE role = 'admin' AND email_verified = FALSE`);
        
    } catch (error) {
        console.error('❌ Error adding email verification columns:', error.message);
    }
}

// Create default admin user
async function createDefaultAdmin() {
    try {
        const bcrypt = require('bcryptjs');
        const adminEmail = 'admin@college.edu';
        
        // Check if admin already exists
        const [existingAdmin] = await pool.execute(
            'SELECT id FROM users WHERE email = ? AND role = ?',
            [adminEmail, 'admin']
        );
        
        if (existingAdmin.length === 0) {
            const hashedPassword = await bcrypt.hash('admin123', 12);
            
            await pool.execute(
                'INSERT INTO users (name, email, password, branch, year, role) VALUES (?, ?, ?, ?, ?, ?)',
                ['Admin User', adminEmail, hashedPassword, 'Administration', 0, 'admin']
            );
            
            console.log('✅ Default admin user created');
            console.log('📧 Admin Email: admin@college.edu');
            console.log('🔑 Admin Password: admin123');
        }
    } catch (error) {
        console.error('❌ Error creating default admin:', error.message);
    }
}

// Create posts table
async function createPostsTable() {
    try {
        const createPostsQuery = `
            CREATE TABLE IF NOT EXISTS posts (
                id INT PRIMARY KEY AUTO_INCREMENT,
                user_id INT NOT NULL,
                title VARCHAR(255) NOT NULL,
                description TEXT NOT NULL,
                category ENUM('academic', 'infrastructure', 'food', 'transport', 'hostel', 'library', 'sports', 'other') NOT NULL,
                priority ENUM('low', 'medium', 'high', 'critical') DEFAULT 'medium',
                status ENUM('pending', 'in_progress', 'resolved', 'rejected') DEFAULT 'pending',
                image_url VARCHAR(500),
                likes_count INT DEFAULT 0,
                votes INT DEFAULT 0,
                views_count INT DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                INDEX idx_user_id (user_id),
                INDEX idx_category (category),
                INDEX idx_status (status),
                INDEX idx_created_at (created_at)
            )
        `;
        
        await pool.execute(createPostsQuery);
        console.log('✅ Posts table ensured to exist');
        
        // Add votes column if it doesn't exist (migration)
        await addVotesColumn();
        
        // Add admin_notes column if it doesn't exist (migration)
        await addAdminNotesColumn();
        
    } catch (error) {
        console.error('❌ Error creating posts table:', error.message);
    }
}

// Add votes column to existing posts table
async function addVotesColumn() {
    try {
        // Check if votes column exists
        const [columns] = await pool.execute(`
            SELECT COLUMN_NAME 
            FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_SCHEMA = DATABASE() 
            AND TABLE_NAME = 'posts' 
            AND COLUMN_NAME = 'votes'
        `);
        
        if (columns.length === 0) {
            // Add votes column
            await pool.execute(`
                ALTER TABLE posts 
                ADD COLUMN votes INT DEFAULT 0 AFTER likes_count
            `);
            console.log('✅ Added votes column to posts table');
        }
    } catch (error) {
        console.error('❌ Error adding votes column:', error.message);
    }
}

// Add admin_notes column to existing posts table
async function addAdminNotesColumn() {
    try {
        // Check if admin_notes column exists
        const [columns] = await pool.execute(`
            SELECT COLUMN_NAME 
            FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_SCHEMA = DATABASE() 
            AND TABLE_NAME = 'posts' 
            AND COLUMN_NAME = 'admin_notes'
        `);
        
        if (columns.length === 0) {
            // Add admin_notes column
            await pool.execute(`
                ALTER TABLE posts 
                ADD COLUMN admin_notes TEXT AFTER votes
            `);
            console.log('✅ Added admin_notes column to posts table');
        }
    } catch (error) {
        console.error('❌ Error adding admin_notes column:', error.message);
    }
}

// Create events table
async function createEventsTable() {
    try {
        // First create the basic table if it doesn't exist
        const createEventsQuery = `
            CREATE TABLE IF NOT EXISTS events (
                id INT PRIMARY KEY AUTO_INCREMENT,
                title VARCHAR(255) NOT NULL,
                description TEXT NOT NULL,
                type ENUM('academic', 'cultural', 'sports', 'workshop', 'seminar', 'technical', 'deadline', 'announcement') DEFAULT 'academic',
                priority ENUM('low', 'medium', 'high') DEFAULT 'medium',
                start_date DATE NOT NULL,
                end_date DATE NULL,
                start_time TIME NULL,
                end_time TIME NULL,
                location VARCHAR(255) NULL,
                target_audience VARCHAR(255) NULL,
                status ENUM('upcoming', 'ongoing', 'completed', 'cancelled') DEFAULT 'upcoming',
                notes TEXT NULL,
                created_by INT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE
            )
        `;
        
        await pool.execute(createEventsQuery);
        
        // Now update the table structure for existing installations
        await updateEventsTable();
        
        console.log('✅ Events table ensured to exist with updated structure');
    } catch (error) {
        console.error('❌ Error creating events table:', error.message);
    }
}

// Update events table structure for existing installations
async function updateEventsTable() {
    try {
        // Check if we need to migrate from old structure to new structure
        const [columns] = await pool.execute("SHOW COLUMNS FROM events");
        const columnNames = columns.map(col => col.Field);
        
        // Add new columns if they don't exist
        if (!columnNames.includes('type')) {
            await pool.execute(`
                ALTER TABLE events 
                ADD COLUMN type ENUM('academic', 'cultural', 'sports', 'workshop', 'seminar', 'technical', 'deadline', 'announcement') DEFAULT 'academic'
            `);
            console.log('✅ Added type column to events table');
        }
        
        if (!columnNames.includes('start_date') && columnNames.includes('event_date')) {
            // Migrate event_date to start_date
            await pool.execute(`ALTER TABLE events ADD COLUMN start_date DATE`);
            await pool.execute(`UPDATE events SET start_date = event_date WHERE start_date IS NULL`);
            await pool.execute(`ALTER TABLE events MODIFY start_date DATE NOT NULL`);
            // Drop the old event_date column
            await pool.execute(`ALTER TABLE events DROP COLUMN event_date`);
            console.log('✅ Migrated event_date to start_date and dropped old column');
        } else if (!columnNames.includes('start_date')) {
            await pool.execute(`ALTER TABLE events ADD COLUMN start_date DATE NOT NULL`);
        }
        
        // Drop event_date column if it still exists (safety check)
        if (columnNames.includes('event_date')) {
            await pool.execute(`ALTER TABLE events DROP COLUMN event_date`);
            console.log('✅ Dropped old event_date column');
        }
        
        if (!columnNames.includes('end_date')) {
            await pool.execute(`ALTER TABLE events ADD COLUMN end_date DATE NULL`);
        }
        
        if (!columnNames.includes('start_time') && columnNames.includes('event_time')) {
            // Migrate event_time to start_time
            await pool.execute(`ALTER TABLE events ADD COLUMN start_time TIME`);
            await pool.execute(`UPDATE events SET start_time = event_time WHERE start_time IS NULL`);
            // Drop the old event_time column
            await pool.execute(`ALTER TABLE events DROP COLUMN event_time`);
            console.log('✅ Migrated event_time to start_time and dropped old column');
        } else if (!columnNames.includes('start_time')) {
            await pool.execute(`ALTER TABLE events ADD COLUMN start_time TIME NULL`);
        }
        
        // Drop event_time column if it still exists (safety check)
        if (columnNames.includes('event_time')) {
            await pool.execute(`ALTER TABLE events DROP COLUMN event_time`);
            console.log('✅ Dropped old event_time column');
        }
        
        if (!columnNames.includes('end_time')) {
            await pool.execute(`ALTER TABLE events ADD COLUMN end_time TIME NULL`);
        }
        
        if (!columnNames.includes('target_audience')) {
            await pool.execute(`ALTER TABLE events ADD COLUMN target_audience VARCHAR(255) NULL`);
        }
        
        if (!columnNames.includes('notes')) {
            await pool.execute(`ALTER TABLE events ADD COLUMN notes TEXT NULL`);
        }
        
        if (!columnNames.includes('image_url')) {
            await pool.execute(`ALTER TABLE events ADD COLUMN image_url VARCHAR(500) NULL`);
            console.log('✅ Added image_url column to events table');
        }
        
        // Update type column if it was category
        if (columnNames.includes('category') && !columnNames.includes('type')) {
            await pool.execute(`
                UPDATE events SET type = CASE 
                    WHEN category = 'academic' THEN 'academic'
                    WHEN category = 'cultural' THEN 'cultural' 
                    WHEN category = 'sports' THEN 'sports'
                    WHEN category = 'technical' THEN 'technical'
                    ELSE 'academic'
                END WHERE type IS NULL
            `);
        }
        
        console.log('✅ Events table structure updated successfully');
        
    } catch (error) {
        console.error('❌ Error updating events table structure:', error.message);
    }
}

// Create user votes table to track who voted on which post
async function createUserVotesTable() {
    try {
        const createUserVotesQuery = `
            CREATE TABLE IF NOT EXISTS user_votes (
                id INT PRIMARY KEY AUTO_INCREMENT,
                user_id INT NOT NULL,
                post_id INT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
                UNIQUE KEY unique_user_post (user_id, post_id)
            )
        `;
        
        await pool.execute(createUserVotesQuery);
        console.log('✅ User votes table ensured to exist');
    } catch (error) {
        console.error('❌ Error creating user votes table:', error.message);
    }
}

// Create notifications table for admin actions
async function createNotificationsTable() {
    try {
        const createNotificationsQuery = `
            CREATE TABLE IF NOT EXISTS notifications (
                id INT PRIMARY KEY AUTO_INCREMENT,
                user_id INT NOT NULL,
                type ENUM('post_deleted', 'post_approved', 'post_rejected', 'personal_message') NOT NULL,
                title VARCHAR(255) NOT NULL,
                message TEXT NOT NULL,
                admin_remark TEXT,
                post_data JSON,
                admin_id INT,
                is_read BOOLEAN DEFAULT FALSE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (admin_id) REFERENCES users(id) ON DELETE SET NULL,
                INDEX idx_user_id (user_id),
                INDEX idx_type (type),
                INDEX idx_created_at (created_at)
            )
        `;
        
        await pool.execute(createNotificationsQuery);
        console.log('✅ Notifications table ensured to exist');
        
        // Add admin_id column if it doesn't exist
        await addAdminIdColumn();
    } catch (error) {
        console.error('❌ Error creating notifications table:', error.message);
    }
}

// Add admin_id column to existing notifications table if it doesn't exist
async function addAdminIdColumn() {
    try {
        // Check if admin_id column exists
        const [columns] = await pool.execute(`
            SELECT COLUMN_NAME 
            FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_SCHEMA = DATABASE() 
            AND TABLE_NAME = 'notifications' 
            AND COLUMN_NAME = 'admin_id'
        `);
        
        if (columns.length === 0) {
            // Add admin_id column
            await pool.execute(`
                ALTER TABLE notifications 
                ADD COLUMN admin_id INT,
                ADD FOREIGN KEY (admin_id) REFERENCES users(id) ON DELETE SET NULL
            `);
            console.log('✅ Added admin_id column to notifications table');
        }
        
        // Update enum to include personal_message if not exists
        await updateNotificationTypeEnum();
    } catch (error) {
        console.error('❌ Error adding admin_id column:', error.message);
    }
}

// Update notification type enum to include personal_message
async function updateNotificationTypeEnum() {
    try {
        await pool.execute(`
            ALTER TABLE notifications 
            MODIFY COLUMN type ENUM('post_deleted', 'post_approved', 'post_rejected', 'personal_message') NOT NULL
        `);
        console.log('✅ Updated notification type enum to include personal_message');
    } catch (error) {
        console.error('❌ Error updating notification type enum:', error.message);
    }
}

// Create resources table for file sharing system
async function createResourcesTable() {
    try {
        const createResourcesQuery = `
            CREATE TABLE IF NOT EXISTS resources (
                id INT PRIMARY KEY AUTO_INCREMENT,
                title VARCHAR(255) NOT NULL,
                description TEXT,
                subject VARCHAR(100) NOT NULL,
                branch VARCHAR(50) NOT NULL,
                year INT NOT NULL,
                semester INT DEFAULT NULL,
                file_path VARCHAR(500) NOT NULL,
                file_name VARCHAR(255) NOT NULL,
                original_name VARCHAR(255) NOT NULL,
                file_size BIGINT NOT NULL,
                file_type VARCHAR(100) NOT NULL,
                mime_type VARCHAR(100) NOT NULL,
                uploaded_by INT NOT NULL,
                upload_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                download_count INT DEFAULT 0,
                is_active BOOLEAN DEFAULT TRUE,
                tags JSON DEFAULT NULL,
                INDEX idx_branch_year (branch, year),
                INDEX idx_subject (subject),
                INDEX idx_upload_date (upload_date),
                INDEX idx_file_type (file_type),
                FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE CASCADE
            )
        `;
        
        await pool.execute(createResourcesQuery);
        console.log('✅ Resources table ensured to exist');
    } catch (error) {
        console.error('❌ Error creating resources table:', error.message);
    }
}

// Create comments table
async function createCommentsTable() {
    try {
        const createCommentsQuery = `
            CREATE TABLE IF NOT EXISTS comments (
                id INT PRIMARY KEY AUTO_INCREMENT,
                post_id INT NOT NULL,
                user_id INT NOT NULL,
                comment_text TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                is_active BOOLEAN DEFAULT TRUE,
                INDEX idx_post_id (post_id),
                INDEX idx_user_id (user_id),
                INDEX idx_created_at (created_at),
                FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `;
        
        await pool.execute(createCommentsQuery);
        console.log('✅ Comments table ensured to exist');
    } catch (error) {
        console.error('❌ Error creating comments table:', error.message);
    }
}

module.exports = {
    pool,
    testConnection,
    initializeDatabase,
    createResourcesTable,
    createCommentsTable
};