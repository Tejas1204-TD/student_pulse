// Mock authentication system for development when database is not available
const jwt = require('jsonwebtoken');

const mockUsers = [
    // All demo users cleared - ready for fresh registration
];

const mockLogin = (email, password) => {
    console.log('MockLogin attempt:', { email, password });
    console.log('Available users:', mockUsers.map(u => ({ email: u.email, password: u.password })));
    
    const user = mockUsers.find(u => u.email === email && u.password === password);
    console.log('Found user:', user ? user.email : 'Not found');
    
    if (user) {
        const { password: _, ...userWithoutPassword } = user;
        return userWithoutPassword;
    }
    return null;
};

const mockRegister = (userData) => {
    // Check if user already exists
    const existingUser = mockUsers.find(u => u.email === userData.email);
    if (existingUser) {
        return null; // User already exists
    }
    
    const newUser = {
        id: mockUsers.length + 1,
        ...userData,
        role: 'student'
    };
    mockUsers.push(newUser);
    console.log('Mock user registered:', newUser.email);
    console.log('Current mock users:', mockUsers.map(u => ({ email: u.email, name: u.name })));
    
    const { password: _, ...userWithoutPassword } = newUser;
    return userWithoutPassword;
};

const createMockToken = (user) => {
    return jwt.sign(
        { 
            userId: user.id, 
            email: user.email, 
            role: user.role 
        },
        process.env.JWT_SECRET || 'fallback-secret',
        { expiresIn: '24h' }
    );
};

module.exports = {
    mockLogin,
    mockRegister,
    createMockToken,
    mockUsers
};