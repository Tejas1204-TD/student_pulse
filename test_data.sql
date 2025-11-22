-- Quick test data for admin remarks
UPDATE posts SET 
    status = 'pending',
    admin_notes = NULL,
    votes = 3
WHERE id = 1;

-- Ensure all posts have proper default status
UPDATE posts SET status = 'pending' WHERE status IS NULL OR status = '';

-- Insert a sample post if none exists
INSERT IGNORE INTO posts (user_id, title, description, status, votes, created_at) 
VALUES (1, 'Test Issue: Broken Wifi in Library', 'WiFi is not working properly in the main library. Students are facing connectivity issues.', 'pending', 3, NOW());