const { pool } = require('../config/database');

// Helper function to format time ago
const getTimeAgo = (date) => {
    const now = new Date();
    const diffTime = Math.abs(now - new Date(date));
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    const diffHours = Math.floor(diffTime / (1000 * 60 * 60));
    const diffMinutes = Math.floor(diffTime / (1000 * 60));
    
    if (diffDays > 0) {
        return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    } else if (diffHours > 0) {
        return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    } else if (diffMinutes > 0) {
        return `${diffMinutes} minute${diffMinutes > 1 ? 's' : ''} ago`;
    } else {
        return 'Just now';
    }
};

// Helper function to get status color
const getStatusColor = (status) => {
    switch (status) {
        case 'upcoming': return '#3b82f6'; // Blue
        case 'ongoing': return '#10b981'; // Green
        case 'completed': return '#6b7280'; // Gray
        case 'cancelled': return '#ef4444'; // Red
        default: return '#3b82f6';
    }
};

// Helper function to get priority color
const getPriorityColor = (priority) => {
    switch (priority) {
        case 'high': return '#ef4444'; // Red
        case 'medium': return '#f59e0b'; // Yellow
        case 'low': return '#10b981'; // Green
        default: return '#f59e0b';
    }
};

// Get all events
const getAllEvents = async (req, res) => {
    try {
        console.log('📋 Fetching all events from database...');
        
        const [events] = await pool.execute(`
            SELECT 
                e.*,
                u.name as admin_name,
                u.email as admin_email
            FROM events e
            JOIN users u ON e.created_by = u.id
            ORDER BY e.start_date ASC, e.start_time ASC
        `);

        console.log(`📊 Found ${events.length} events in database`);

        // Format events for display
        const formattedEvents = events.map(event => ({
            ...event,
            timeAgo: getTimeAgo(event.created_at),
            statusColor: getStatusColor(event.status),
            priorityColor: getPriorityColor(event.priority)
        }));

        // Check for success/error messages in query params
        const successMessage = req.query.success || null;
        const errorMessage = req.query.error || null;

        return res.render('events', {
            title: 'Pulse Student - Events',
            page: 'events',
            events: formattedEvents,
            success: successMessage,
            error: errorMessage
        });

    } catch (error) {
        console.error('❌ Error fetching events:', error);
        return res.render('events', {
            title: 'Pulse Student - Events',
            page: 'events',
            events: [],
            success: null,
            error: 'Failed to load events. Please try again.'
        });
    }
};

// Create new event (Admin only)
const createEvent = async (req, res) => {
    try {
        const { 
            title, 
            description, 
            type, 
            priority = 'medium', 
            start_date, 
            end_date, 
            start_time, 
            end_time, 
            location, 
            target_audience, 
            status = 'upcoming', 
            notes 
        } = req.body;
        const createdBy = req.user.id;
        
        // Handle image upload (using fields instead of single)
        const eventImage = req.files && req.files.eventImage && req.files.eventImage[0] 
            ? `/uploads/events/${req.files.eventImage[0].filename}` 
            : null;

        console.log('📝 Creating new event:', { 
            title, 
            type, 
            priority, 
            start_date, 
            start_time,
            eventImage,
            createdBy 
        });

        // Validation
        if (!title || !description || !start_date || !type) {
            return res.status(400).json({ 
                success: false, 
                message: 'Title, description, start date, and event type are required' 
            });
        }

        // Check if user is admin
        if (req.user.role !== 'admin') {
            return res.status(403).json({ 
                success: false, 
                message: 'Only administrators can create events' 
            });
        }

        // Insert event into database
        const [result] = await pool.execute(
            `INSERT INTO events (
                title, 
                description, 
                type, 
                priority, 
                start_date, 
                end_date, 
                start_time, 
                end_time, 
                location, 
                target_audience, 
                status, 
                notes, 
                image_url,
                created_by
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                title, 
                description, 
                type, 
                priority, 
                start_date, 
                end_date || null, 
                start_time || null, 
                end_time || null, 
                location || null, 
                target_audience || null, 
                status, 
                notes || null, 
                eventImage,
                createdBy
            ]
        );

        console.log(`✅ Event created successfully with ID: ${result.insertId}`);

        return res.json({ 
            success: true, 
            message: 'Event created successfully!',
            eventId: result.insertId
        });

    } catch (error) {
        console.error('❌ Error creating event:', error);
        return res.status(500).json({ 
            success: false, 
            message: 'Failed to create event. Please try again.' 
        });
    }
};

// Delete event (Admin only)
const deleteEvent = async (req, res) => {
    try {
        const { eventId } = req.params;

        console.log(`🗑️ Admin attempting to delete event ${eventId}`);

        // Check if user is admin
        if (req.user.role !== 'admin') {
            return res.status(403).json({ 
                success: false, 
                message: 'Only administrators can delete events' 
            });
        }

        // Delete event
        const [result] = await pool.execute(
            'DELETE FROM events WHERE id = ?',
            [eventId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ 
                success: false, 
                message: 'Event not found' 
            });
        }

        console.log(`✅ Event ${eventId} deleted successfully`);

        return res.json({ 
            success: true, 
            message: 'Event deleted successfully!' 
        });

    } catch (error) {
        console.error('❌ Error deleting event:', error);
        return res.status(500).json({ 
            success: false, 
            message: 'Failed to delete event. Please try again.' 
        });
    }
};

// Get single event (for editing)
const getSingleEvent = async (req, res) => {
    try {
        const { eventId } = req.params;

        console.log(`📋 Fetching event ${eventId} for editing`);

        // Check if user is admin
        if (req.user.role !== 'admin') {
            return res.status(403).json({ 
                success: false, 
                message: 'Only administrators can access event details for editing' 
            });
        }

        const [events] = await pool.execute(
            'SELECT * FROM events WHERE id = ?',
            [eventId]
        );

        if (events.length === 0) {
            return res.status(404).json({ 
                success: false, 
                message: 'Event not found' 
            });
        }

        return res.json(events[0]);

    } catch (error) {
        console.error('❌ Error fetching single event:', error);
        return res.status(500).json({ 
            success: false, 
            message: 'Failed to fetch event details' 
        });
    }
};

// Verify admin credentials for event creation
const verifyAdminForEvent = async (req, res) => {
    try {
        const { email, password } = req.body;
        const bcrypt = require('bcryptjs');

        console.log('🔐 Verifying admin credentials for event creation');

        if (!email || !password) {
            return res.status(400).json({ 
                success: false, 
                error: 'Email and password are required' 
            });
        }

        // Check if user exists and is admin
        const [users] = await pool.execute(
            'SELECT id, name, email, password, role FROM users WHERE email = ? AND role = "admin"',
            [email]
        );

        if (users.length === 0) {
            return res.status(401).json({ 
                success: false, 
                error: 'Invalid admin credentials' 
            });
        }

        const admin = users[0];

        // Verify password
        const isValidPassword = await bcrypt.compare(password, admin.password);
        if (!isValidPassword) {
            return res.status(401).json({ 
                success: false, 
                error: 'Invalid admin credentials' 
            });
        }

        console.log(`✅ Admin ${admin.name} verified for event creation`);

        return res.json({ 
            success: true, 
            message: 'Admin verified successfully',
            admin: {
                id: admin.id,
                name: admin.name,
                email: admin.email
            }
        });

    } catch (error) {
        console.error('❌ Error verifying admin:', error);
        return res.status(500).json({ 
            success: false, 
            error: 'Failed to verify admin credentials' 
        });
    }
};

module.exports = {
    getAllEvents,
    createEvent,
    deleteEvent,
    getSingleEvent,
    verifyAdminForEvent
};