const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { pool } = require('../config/database');
const { mockLogin, mockRegister, createMockToken, mockUsers } = require('../config/mockAuth');
const emailService = require('../services/emailService');
const otpService = require('../services/simpleOtpService');
const smsOtpService = require('../services/smsOtpService');

// Helper function to determine if request expects JSON
const isJsonRequest = (req) => {
    return req.get('Content-Type') === 'application/json' || 
           req.get('Accept')?.includes('application/json');
};

// Helper function to send appropriate response
const sendResponse = (res, data, isJson = false) => {
    if (isJson) {
        return res.json(data.json);
    } else {
        // Handle redirects for successful operations
        if (data.json && data.json.redirectUrl && data.json.success) {
            const redirectUrl = data.json.redirectUrl + (data.json.email ? `?email=${encodeURIComponent(data.json.email)}` : '');
            return res.redirect(redirectUrl);
        }
        
        if (data.status) {
            return res.status(data.status).render(data.view, data.data);
        } else {
            return res.render(data.view, data.data);
        }
    }
};

// Register user with dual OTP verification
const registerUser = async (req, res) => {
    try {
        const { firstName, lastName, email, studentId, phone, branch, year, password, confirmPassword } = req.body;
        
        const isJson = isJsonRequest(req);
        
        // Validation
        if (!firstName || !lastName || !email || !studentId || !phone || !branch || !year || !password || !confirmPassword) {
            const errorData = {
                status: 400,
                view: 'register',
                data: {
                    title: 'Pulse Student - Register',
                    page: 'register',
                    error: 'All fields are required',
                    formData: req.body
                },
                json: { success: false, error: 'All fields are required' }
            };
            return sendResponse(res, errorData, isJson);
        }

        // Validate phone number format
        if (!smsOtpService.validatePhoneNumber(phone)) {
            const errorData = {
                status: 400,
                view: 'register',
                data: {
                    title: 'Pulse Student - Register',
                    page: 'register',
                    error: 'Please enter a valid phone number',
                    formData: req.body
                },
                json: { success: false, error: 'Please enter a valid phone number' }
            };
            return sendResponse(res, errorData, isJson);
        }
        
        // Check password match
        if (password !== confirmPassword) {
            const errorData = {
                status: 400,
                view: 'register',
                data: {
                    title: 'Pulse Student - Register',
                    page: 'register',
                    error: 'Passwords do not match',
                    formData: req.body
                },
                json: { success: false, error: 'Passwords do not match' }
            };
            return sendResponse(res, errorData, isJson);
        }
        
        // Check password length
        if (password.length < 6) {
            const errorData = {
                status: 400,
                view: 'register',
                data: {
                    title: 'Pulse Student - Register',
                    page: 'register',
                    error: 'Password must be at least 6 characters long',
                    formData: req.body
                },
                json: { success: false, error: 'Password must be at least 6 characters long' }
            };
            return sendResponse(res, errorData, isJson);
        }
        
        // Create full name
        const fullName = `${firstName} ${lastName}`;
        
        // Hash password first (needed for both database and session storage)
        console.log('🔐 Hashing password for:', email);
        const hashedPassword = await bcrypt.hash(password, 12);
        console.log('🔑 Password hashed, length:', hashedPassword.length);
        
        try {
            // Try database registration first
            console.log('🔍 Checking if user exists:', email, phone);
            const [existingUser] = await pool.execute(
                'SELECT id FROM users WHERE email = ? OR phone = ?',
                [email, phone]
            );
            
            if (existingUser.length > 0) {
                console.log('❌ User already exists:', email);
                const errorData = {
                    status: 400,
                    view: 'register',
                    data: {
                        title: 'Pulse Student - Register',
                        page: 'register',
                        error: 'User with this email or phone number already exists',
                        formData: req.body
                    },
                    json: { success: false, error: 'User with this email or phone number already exists' }
                };
                return sendResponse(res, errorData, isJson);
            }
            
            // Generate OTPs for both email and phone
            const emailOtp = otpService.generateOTP();
            const phoneOtp = smsOtpService.generateOtp();
            const otpExpiry = otpService.getOTPExpiry();
            
            // Hash OTPs for storage
            const hashedEmailOtp = otpService.hashOTP(emailOtp);
            const hashedPhoneOtp = smsOtpService.hashOtp(phoneOtp);
            
            // Insert user into database with proper OTP setup for verification
            console.log('💾 Inserting user into database:', { name: fullName, email, phone, branch, year });
            const [result] = await pool.execute(
                `INSERT INTO users (name, email, phone, password, branch, year, 
                 email_verified, registration_completed, otp_type, email_otp_verified) 
                 VALUES (?, ?, ?, ?, ?, ?, FALSE, FALSE, 'registration', FALSE)`,
                [fullName, email, phone, hashedPassword, branch, parseInt(year)]
            );
            
            console.log('✅ New user registered, awaiting email verification:', { id: result.insertId, name: fullName, email, phone });
            
        } catch (dbError) {
            console.warn('⚠️ Database connection failed, using temporary registration pending verification');
            
            // Check if user already exists in mock system
            const existingMockUser = mockUsers.find(u => u.email === email || u.phone === phone);
            if (existingMockUser) {
                const errorData = {
                    status: 400,
                    view: 'register',
                    data: {
                        title: 'Pulse Student - Register',
                        page: 'register',
                        error: 'User with this email or phone number already exists',
                        formData: req.body
                    },
                    json: { success: false, error: 'User with this email or phone number already exists' }
                };
                return sendResponse(res, errorData, isJson);
            }
            
            // Store pending registration data (DO NOT create user yet)
            const pendingRegistration = {
                name: fullName,
                email,
                phone,
                password: hashedPassword,
                branch,
                year: parseInt(year),
                emailOtp: null,
                phoneOtp: null,
                emailOtpExpiry: null,
                phoneOtpExpiry: null,
                emailVerified: false,
                phoneVerified: false,
                registrationTime: new Date()
            };
            
            // Generate OTPs for verification
            const emailOtp = otpService.generateOTP();
            const phoneOtp = smsOtpService.generateOtp();
            const otpExpiry = otpService.getOTPExpiry();
            
            // Store OTP data for verification
            pendingRegistration.emailOtp = otpService.hashOTP(emailOtp);
            pendingRegistration.phoneOtp = smsOtpService.hashOtp(phoneOtp);
            pendingRegistration.emailOtpExpiry = otpExpiry;
            pendingRegistration.phoneOtpExpiry = otpExpiry;
            
            // Store in session or temporary storage for verification
            req.session.pendingRegistration = pendingRegistration;
            
            // Send OTPs for verification
            const otpPromises = [];
            
            // Send email OTP
            otpPromises.push(
                otpService.sendRegistrationOTP(email, fullName, emailOtp)
                    .then(result => ({ type: 'email', success: result.success, error: result.error }))
                    .catch(error => ({ type: 'email', success: false, error: error.message }))
            );
            
            // Send phone OTP
            otpPromises.push(
                smsOtpService.sendOtpSms(phone, phoneOtp)
                    .then(result => ({ type: 'phone', success: result.success, error: result.error }))
                    .catch(error => ({ type: 'phone', success: false, error: error.message }))
            );
            
            const otpResults = await Promise.all(otpPromises);
            
            // Log OTP sending results
            otpResults.forEach(result => {
                if (result.success) {
                    console.log(`✅ ${result.type.toUpperCase()} OTP sent successfully (mock mode)`);
                } else {
                    console.error(`❌ Failed to send ${result.type.toUpperCase()} OTP (mock mode):`, result.error);
                }
            });
            
            console.log('✅ Mock user registered with real OTP delivery:', newUser);
        }
        
        // Send success response with simple email OTP verification redirect
        const successData = {
            view: 'verify-email-otp',
            data: {
                title: 'Verify Your Email - Pulse Student',
                page: 'verify-email-otp',
                email: email,
                type: 'registration'
            },
            json: { 
                success: true, 
                message: 'Registration successful! Please check your email for verification code.',
                redirectUrl: '/verify-email-otp',
                email: email,
                type: 'registration'
            }
        };
        return sendResponse(res, successData, isJson);
        
    } catch (error) {
        console.error('❌ Registration error:', error);
        const errorData = {
            status: 500,
            view: 'register',
            data: {
                title: 'Pulse Student - Register',
                page: 'register',
                error: 'Something went wrong. Please try again.',
                formData: req.body
            },
            json: { success: false, error: 'Something went wrong. Please try again.' }
        };
        return sendResponse(res, errorData, isJsonRequest(req));
    }
};

// Login user
const loginUser = async (req, res) => {
    try {
        const { email, password, remember } = req.body;
        const isJson = isJsonRequest(req);
        
        // Validation
        if (!email || !password) {
            const errorData = {
                status: 400,
                view: 'login',
                data: {
                    title: 'Pulse Student - Login',
                    page: 'login',
                    error: 'Email and password are required',
                    formData: req.body
                },
                json: { success: false, error: 'Email and password are required' }
            };
            return sendResponse(res, errorData, isJson);
        }
        
        let user = null;
        
        try {
            // Try database authentication first
            console.log('🔍 Attempting database login for:', email);
            const [users] = await pool.execute(
                'SELECT id, name, email, password, branch, year, role, email_otp_verified, phone_otp_verified, registration_completed, email_verified FROM users WHERE email = ?',
                [email]
            );
            
            console.log('📊 Found users in DB:', users.length);
            
            if (users.length > 0) {
                const dbUser = users[0];
                console.log('🔐 Checking password for user:', dbUser.email);
                // Check password
                const isPasswordValid = await bcrypt.compare(password, dbUser.password);
                console.log('🔑 Password valid:', isPasswordValid);
                
                if (isPasswordValid) {
                    // Check if registration is completed with email verification
                    console.log('🔍 User status - registration_completed:', dbUser.registration_completed, 'email_verified:', dbUser.email_verified);
                    if (!dbUser.registration_completed || !dbUser.email_verified) {
                        console.log('❌ User registration not completed, email verification required');
                        const errorData = {
                            status: 400,
                            view: 'login',
                            data: {
                                title: 'Pulse Student - Login',
                                page: 'login',
                                error: 'Please verify your email address to complete registration.',
                                formData: req.body
                            },
                            json: { 
                                success: false, 
                                error: 'Please verify your email address to complete registration.',
                                redirectUrl: '/verify-email-otp',
                                requiresVerification: true
                            }
                        };
                        return sendResponse(res, errorData, isJson);
                    }
                    
                    user = dbUser;
                    console.log('✅ Database authentication successful');
                } else {
                    console.log('❌ Invalid password for user:', email);
                }
            } else {
                console.log('❌ No user found with email:', email);
            }
        } catch (dbError) {
            console.warn('❌ Database error, trying mock authentication:', dbError.message);
            console.log('Attempting mock login for:', email);
            // Use mock authentication
            user = mockLogin(email, password);
            console.log('Mock login result:', user ? 'Success' : 'Failed');
        }
        
        if (!user) {
            const errorData = {
                status: 400,
                view: 'login',
                data: {
                    title: 'Pulse Student - Login',
                    page: 'login',
                    error: 'Invalid email or password',
                    formData: req.body
                },
                json: { success: false, error: 'Invalid email or password' }
            };
            return sendResponse(res, errorData, isJson);
        }
        
        // Check if email is verified (skip for admin users)
        if (user.role !== 'admin' && user.email_verified === 0) {
            const errorData = {
                status: 400,
                view: 'login',
                data: {
                    title: 'Pulse Student - Login',
                    page: 'login',
                    error: 'Please verify your email address before logging in. Check your inbox for a verification link.',
                    formData: req.body,
                    showResendVerification: true,
                    userEmail: email
                },
                json: { 
                    success: false, 
                    error: 'Email not verified. Please check your email and verify your account.',
                    needsVerification: true,
                    email: email
                }
            };
            return sendResponse(res, errorData, isJson);
        }
        
        // Create JWT token
        const token = jwt.sign(
            { 
                userId: user.id, 
                email: user.email, 
                role: user.role 
            },
            process.env.JWT_SECRET,
            { expiresIn: remember ? '30d' : '1d' }
        );
        
        // Set token in cookie
        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            maxAge: remember ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000 // 30 days or 1 day
        });
        
        // Store user info in session
        req.session.user = {
            id: user.id,
            name: user.name,
            email: user.email,
            branch: user.branch,
            year: user.year,
            role: user.role
        };
        
        // Also store userId directly for easier access
        req.session.userId = user.id;
        
        console.log('✅ User logged in:', { id: user.id, name: user.name, email: user.email, role: user.role });
        
        // Send success response
        if (isJson) {
            const redirectUrl = user.role === 'admin' ? '/admin' : '/';
            return res.json({ success: true, message: 'Login successful!', redirect: redirectUrl });
        } else {
            // Redirect based on role for form submissions
            if (user.role === 'admin') {
                res.redirect('/admin');
            } else {
                res.redirect('/');
            }
        }
        
    } catch (error) {
        console.error('❌ Login error:', error);
        const errorData = {
            status: 500,
            view: 'login',
            data: {
                title: 'Pulse Student - Login',
                page: 'login',
                error: 'Something went wrong. Please try again.',
                formData: req.body
            },
            json: { success: false, error: 'Something went wrong. Please try again.' }
        };
        return sendResponse(res, errorData, isJson);
    }
};

// Admin Login
const adminLogin = async (req, res) => {
    try {
        const { email, password, adminCode } = req.body;
        const isJson = isJsonRequest(req);
        
        // Validation
        if (!email || !password || !adminCode) {
            const errorData = {
                status: 400,
                view: 'admin-login',
                data: {
                    title: 'Pulse Student - Admin Login',
                    page: 'admin-login',
                    error: 'All fields are required',
                    formData: req.body
                },
                json: { success: false, error: 'All fields are required' }
            };
            return sendResponse(res, errorData, isJson);
        }
        
        // Check admin code
        if (adminCode !== 'PULSE2025') {
            const errorData = {
                status: 400,
                view: 'admin-login',
                data: {
                    title: 'Pulse Student - Admin Login',
                    page: 'admin-login',
                    error: 'Invalid admin access code',
                    formData: req.body
                },
                json: { success: false, error: 'Invalid admin access code' }
            };
            return sendResponse(res, errorData, isJson);
        }
        
        let admin = null;
        
        try {
            // Try database authentication
            console.log('🔍 Attempting admin login for:', email);
            const [admins] = await pool.execute(
                'SELECT id, name, email, password, branch, year, role FROM users WHERE email = ? AND role = ?',
                [email, 'admin']
            );
            
            console.log('📊 Found admins in DB:', admins.length);
            
            if (admins.length > 0) {
                const dbAdmin = admins[0];
                console.log('🔐 Checking password for admin:', dbAdmin.email);
                const isPasswordValid = await bcrypt.compare(password, dbAdmin.password);
                console.log('🔑 Password valid:', isPasswordValid);
                if (isPasswordValid) {
                    admin = dbAdmin;
                    console.log('✅ Database admin authentication successful');
                }
            } else {
                console.log('❌ No admin found with email:', email);
            }
        } catch (dbError) {
            console.warn('❌ Database error, trying mock admin authentication:', dbError.message);
            console.log('Attempting mock admin login for:', email);
            // Use mock authentication for admin
            const mockAdmin = mockLogin(email, password);
            console.log('Mock admin login result:', mockAdmin ? 'Success' : 'Failed');
            if (mockAdmin && mockAdmin.role === 'admin') {
                admin = mockAdmin;
            }
        }
        
        if (!admin) {
            const errorData = {
                status: 400,
                view: 'admin-login',
                data: {
                    title: 'Pulse Student - Admin Login',
                    page: 'admin-login',
                    error: 'Invalid admin credentials',
                    formData: req.body
                },
                json: { success: false, error: 'Invalid admin credentials' }
            };
            return sendResponse(res, errorData, isJson);
        }
        
        // Create JWT token
        const token = jwt.sign(
            { 
                userId: admin.id, 
                email: admin.email, 
                role: admin.role 
            },
            process.env.JWT_SECRET,
            { expiresIn: '8h' } // Admin sessions expire in 8 hours
        );
        
        // Set token in cookie
        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            maxAge: 8 * 60 * 60 * 1000 // 8 hours
        });
        
        // Store admin info in session
        req.session.user = {
            id: admin.id,
            name: admin.name,
            email: admin.email,
            branch: admin.branch,
            year: admin.year,
            role: admin.role
        };
        
        console.log('✅ Admin logged in:', { id: admin.id, name: admin.name, email: admin.email });
        
        // Send success response
        if (isJson) {
            return res.json({ success: true, message: 'Admin login successful!', redirect: '/admin' });
        } else {
            res.redirect('/admin');
        }
        
    } catch (error) {
        console.error('❌ Admin login error:', error);
        const isJson = isJsonRequest(req);
        const errorData = {
            status: 500,
            view: 'admin-login',
            data: {
                title: 'Pulse Student - Admin Login',
                page: 'admin-login',
                error: 'Something went wrong. Please try again.',
                formData: req.body
            },
            json: { success: false, error: 'Something went wrong. Please try again.' }
        };
        return sendResponse(res, errorData, isJson);
    }
};

// Logout user
const logoutUser = (req, res) => {
    console.log('🚪 Logout request received from user');
    const isJson = isJsonRequest(req);
    console.log('📤 Request type:', isJson ? 'JSON' : 'Form');
    
    // Clear JWT cookie
    res.clearCookie('token');
    console.log('🍪 JWT token cookie cleared');
    
    // Destroy session
    req.session.destroy((err) => {
        if (err) {
            console.error('❌ Session destruction error:', err);
            if (isJson) {
                return res.status(500).json({ success: false, error: 'Logout failed' });
            } else {
                return res.redirect('/login');
            }
        }
        
        console.log('✅ Session destroyed successfully');
        
        if (isJson) {
            return res.json({ success: true, message: 'Logged out successfully', redirect: '/login' });
        } else {
            res.redirect('/login');
        }
    });
};

// Forgot password - OTP based
const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;
        const isJson = isJsonRequest(req);
        
        if (!email) {
            const errorData = {
                json: { success: false, message: 'Email address is required' }
            };
            return sendResponse(res, errorData, isJson);
        }
        
        // Check if user exists
        const [users] = await pool.execute('SELECT * FROM users WHERE email = ?', [email]);
        
        if (users.length === 0) {
            // Don't reveal if email exists or not for security
            const successData = {
                json: { success: true, message: 'If this email exists in our system, you will receive an OTP for password reset.' }
            };
            return sendResponse(res, successData, isJson);
        }
        
        const user = users[0];
        
        // Generate OTP
        const otp = otpService.generateOTP();
        const otpExpiry = otpService.getOTPExpiry();
        
        // Save OTP to database
        await pool.execute(
            'UPDATE users SET otp_code = ?, otp_expires = ?, otp_type = ?, otp_verified = FALSE WHERE id = ?',
            [otp, otpExpiry, 'reset_password', user.id]
        );
        
        // Send password reset OTP
        const otpResult = await otpService.sendPasswordResetOTP(email, user.name, otp);
        
        if (otpResult.success) {
            console.log('✅ Password reset OTP sent successfully');
            const successData = {
                view: 'verify-otp',
                data: {
                    title: 'Verify OTP - Pulse Student',
                    page: 'verify-otp',
                    email: email,
                    type: 'reset_password',
                    verifyUrl: '/auth/verify-otp',
                    resendUrl: '/auth/resend-otp'
                },
                json: { 
                    success: true, 
                    message: 'OTP sent to your email address. Please check console for OTP.',
                    redirectUrl: '/verify-otp',
                    email: email,
                    type: 'reset_password'
                }
            };
            return sendResponse(res, successData, isJson);
        } else {
            console.error('❌ Failed to send password reset OTP:', otpResult.error);
            const errorData = {
                json: { success: false, message: 'Failed to send OTP. Please try again later.' }
            };
            return sendResponse(res, errorData, isJson);
        }
        
    } catch (error) {
        console.error('❌ Forgot password error:', error);
        const errorData = {
            json: { success: false, message: 'Something went wrong. Please try again.' }
        };
        return sendResponse(res, errorData, isJson);
    }
};

// Reset password
const resetPassword = async (req, res) => {
    try {
        const { token, password } = req.body;
        const isJson = isJsonRequest(req);
        
        if (!token || !password) {
            const errorData = {
                json: { success: false, message: 'Token and password are required' }
            };
            return sendResponse(res, errorData, isJson);
        }
        
        // Validate password strength
        if (password.length < 8) {
            const errorData = {
                json: { success: false, message: 'Password must be at least 8 characters long' }
            };
            return sendResponse(res, errorData, isJson);
        }
        
        // Find user with valid reset token
        const [users] = await pool.execute(
            'SELECT * FROM users WHERE reset_token = ? AND reset_token_expires > NOW()',
            [token]
        );
        
        if (users.length === 0) {
            const errorData = {
                json: { success: false, message: 'Invalid or expired reset token. Please request a new password reset.' }
            };
            return sendResponse(res, errorData, isJson);
        }
        
        const user = users[0];
        
        // Hash new password
        const saltRounds = 12;
        const hashedPassword = await bcrypt.hash(password, saltRounds);
        
        // Update password and clear reset token
        await pool.execute(
            'UPDATE users SET password = ?, reset_token = NULL, reset_token_expires = NULL WHERE id = ?',
            [hashedPassword, user.id]
        );
        
        console.log('✅ Password reset successful for user:', user.email);
        
        const successData = {
            json: { success: true, message: 'Password reset successful. You can now log in with your new password.' }
        };
        return sendResponse(res, successData, isJson);
        
    } catch (error) {
        console.error('❌ Reset password error:', error);
        const errorData = {
            json: { success: false, message: 'Something went wrong. Please try again.' }
        };
        return sendResponse(res, errorData, isJson);
    }
};

// Verify email
const verifyEmail = async (req, res) => {
    try {
        const { token } = req.query;
        
        if (!token) {
            return res.status(400).render('error', {
                title: 'Verification Error',
                message: 'Invalid verification link. Missing token.',
                backLink: '/login'
            });
        }
        
        // Find user with verification token
        const [users] = await pool.execute(
            'SELECT * FROM users WHERE verification_token = ?',
            [token]
        );
        
        if (users.length === 0) {
            return res.status(400).render('error', {
                title: 'Verification Error', 
                message: 'Invalid or expired verification link.',
                backLink: '/login'
            });
        }
        
        const user = users[0];
        
        if (user.email_verified) {
            return res.render('success', {
                title: 'Email Already Verified',
                message: 'Your email address has already been verified. You can log in to your account.',
                backLink: '/login'
            });
        }
        
        // Verify email and clear token
        await pool.execute(
            'UPDATE users SET email_verified = TRUE, verification_token = NULL WHERE id = ?',
            [user.id]
        );
        
        // Send welcome email
        await emailService.sendWelcomeEmail(user.email, user.name);
        
        console.log('✅ Email verified successfully for user:', user.email);
        
        return res.render('success', {
            title: 'Email Verified Successfully',
            message: 'Your email has been verified successfully! You can now log in to your account and start using Pulse Student.',
            backLink: '/login'
        });
        
    } catch (error) {
        console.error('❌ Email verification error:', error);
        return res.status(500).render('error', {
            title: 'Verification Error',
            message: 'Something went wrong during verification. Please try again.',
            backLink: '/login'
        });
    }
};

// Resend verification email
const resendVerification = async (req, res) => {
    try {
        const { email } = req.body;
        const isJson = isJsonRequest(req);
        
        if (!email) {
            const errorData = {
                json: { success: false, message: 'Email address is required' }
            };
            return sendResponse(res, errorData, isJson);
        }
        
        // Find user
        const [users] = await pool.execute('SELECT * FROM users WHERE email = ?', [email]);
        
        if (users.length === 0) {
            const errorData = {
                json: { success: false, message: 'No account found with this email address' }
            };
            return sendResponse(res, errorData, isJson);
        }
        
        const user = users[0];
        
        if (user.email_verified) {
            const errorData = {
                json: { success: false, message: 'Email address is already verified' }
            };
            return sendResponse(res, errorData, isJson);
        }
        
        // Generate new verification token
        const verificationToken = crypto.randomBytes(32).toString('hex');
        
        // Update user with new token
        await pool.execute(
            'UPDATE users SET verification_token = ? WHERE id = ?',
            [verificationToken, user.id]
        );
        
        // Send verification email
        const emailResult = await emailService.sendVerificationEmail(email, user.name, verificationToken);
        
        if (emailResult.success) {
            console.log('✅ Verification email resent successfully');
            const successData = {
                json: { success: true, message: 'Verification email sent successfully. Please check your inbox.' }
            };
            return sendResponse(res, successData, isJson);
        } else {
            console.error('❌ Failed to resend verification email:', emailResult.error);
            const errorData = {
                json: { success: false, message: 'Failed to send verification email. Please try again later.' }
            };
            return sendResponse(res, errorData, isJson);
        }
        
    } catch (error) {
        console.error('❌ Resend verification error:', error);
        const errorData = {
            json: { success: false, message: 'Something went wrong. Please try again.' }
        };
        return sendResponse(res, errorData, isJson);
    }
};

// Verify OTP
const verifyOTP = async (req, res) => {
    try {
        const { email, otp, type } = req.body;
        const isJson = isJsonRequest(req);
        
        if (!email || !otp || !type) {
            const errorData = {
                json: { success: false, message: 'Email, OTP, and type are required' }
            };
            return sendResponse(res, errorData, isJson);
        }
        
        // Find user with matching OTP
        const [users] = await pool.execute(
            'SELECT * FROM users WHERE email = ? AND otp_code = ? AND otp_type = ? AND otp_verified = FALSE',
            [email, otp, type]
        );
        
        if (users.length === 0) {
            const errorData = {
                json: { success: false, message: 'Invalid or expired OTP. Please try again.' }
            };
            return sendResponse(res, errorData, isJson);
        }
        
        const user = users[0];
        
        // Check if OTP is expired
        if (otpService.isOTPExpired(user.otp_expires)) {
            const errorData = {
                json: { success: false, message: 'OTP has expired. Please request a new one.' }
            };
            return sendResponse(res, errorData, isJson);
        }
        
        // OTP verification successful
        if (type === 'registration') {
            // Mark user as verified and clear OTP
            await pool.execute(
                'UPDATE users SET email_verified = TRUE, otp_verified = TRUE, otp_code = NULL, otp_expires = NULL, otp_type = NULL WHERE id = ?',
                [user.id]
            );
            
            // Send welcome email
            await otpService.sendWelcomeEmail(email, user.name);
            
            console.log('✅ Registration OTP verified for user:', user.email);
            
            const successData = {
                json: { 
                    success: true, 
                    message: 'Account verified successfully! You can now log in.',
                    redirectUrl: '/login'
                }
            };
            return sendResponse(res, successData, isJson);
            
        } else if (type === 'reset_password') {
            // Mark OTP as verified but don't clear yet (needed for password reset)
            await pool.execute(
                'UPDATE users SET otp_verified = TRUE WHERE id = ?',
                [user.id]
            );
            
            console.log('✅ Password reset OTP verified for user:', user.email);
            
            const successData = {
                json: { 
                    success: true, 
                    message: 'OTP verified successfully! Please set your new password.',
                    redirectUrl: '/reset-password',
                    email: email,
                    verified: true
                }
            };
            return sendResponse(res, successData, isJson);
        }
        
    } catch (error) {
        console.error('❌ OTP verification error:', error);
        const errorData = {
            json: { success: false, message: 'Something went wrong. Please try again.' }
        };
        return sendResponse(res, errorData, isJson);
    }
};

// Resend OTP
const resendOTP = async (req, res) => {
    try {
        const { email, type } = req.body;
        const isJson = isJsonRequest(req);
        
        if (!email || !type) {
            const errorData = {
                json: { success: false, message: 'Email and type are required' }
            };
            return sendResponse(res, errorData, isJson);
        }
        
        // Find user
        const [users] = await pool.execute('SELECT * FROM users WHERE email = ?', [email]);
        
        if (users.length === 0) {
            const errorData = {
                json: { success: false, message: 'User not found' }
            };
            return sendResponse(res, errorData, isJson);
        }
        
        const user = users[0];
        
        // Generate new OTP
        const otp = otpService.generateOTP();
        const otpExpiry = otpService.getOTPExpiry();
        
        // Update OTP in database
        await pool.execute(
            'UPDATE users SET otp_code = ?, otp_expires = ?, otp_type = ?, otp_verified = FALSE WHERE id = ?',
            [otp, otpExpiry, type, user.id]
        );
        
        // Send appropriate OTP
        let otpResult;
        if (type === 'registration') {
            otpResult = await otpService.sendRegistrationOTP(email, user.name, otp);
        } else if (type === 'reset_password') {
            otpResult = await otpService.sendPasswordResetOTP(email, user.name, otp);
        }
        
        if (otpResult && otpResult.success) {
            console.log('✅ OTP resent successfully');
            const successData = {
                json: { success: true, message: 'New OTP sent successfully. Please check console.' }
            };
            return sendResponse(res, successData, isJson);
        } else {
            const errorData = {
                json: { success: false, message: 'Failed to send OTP. Please try again later.' }
            };
            return sendResponse(res, errorData, isJson);
        }
        
    } catch (error) {
        console.error('❌ Resend OTP error:', error);
        const errorData = {
            json: { success: false, message: 'Something went wrong. Please try again.' }
        };
        return sendResponse(res, errorData, isJson);
    }
};

// Reset password with OTP verification
const resetPasswordWithOTP = async (req, res) => {
    try {
        const { email, password } = req.body;
        const isJson = isJsonRequest(req);
        
        if (!email || !password) {
            const errorData = {
                json: { success: false, message: 'Email and password are required' }
            };
            return sendResponse(res, errorData, isJson);
        }
        
        // Validate password strength
        if (password.length < 8) {
            const errorData = {
                json: { success: false, message: 'Password must be at least 8 characters long' }
            };
            return sendResponse(res, errorData, isJson);
        }
        
        // Find user with verified OTP for password reset
        const [users] = await pool.execute(
            'SELECT * FROM users WHERE email = ? AND otp_type = "reset_password" AND otp_verified = TRUE AND otp_expires > NOW()',
            [email]
        );
        
        if (users.length === 0) {
            const errorData = {
                json: { success: false, message: 'Invalid session. Please request password reset again.' }
            };
            return sendResponse(res, errorData, isJson);
        }
        
        const user = users[0];
        
        // Hash new password
        const saltRounds = 12;
        const hashedPassword = await bcrypt.hash(password, saltRounds);
        
        // Update password and clear OTP data
        await pool.execute(
            'UPDATE users SET password = ?, otp_code = NULL, otp_expires = NULL, otp_type = NULL, otp_verified = FALSE WHERE id = ?',
            [hashedPassword, user.id]
        );
        
        console.log('✅ Password reset with OTP successful for user:', user.email);
        
        const successData = {
            json: { 
                success: true, 
                message: 'Password reset successful. You can now log in with your new password.',
                redirectUrl: '/login'
            }
        };
        return sendResponse(res, successData, isJson);
        
    } catch (error) {
        console.error('❌ Reset password with OTP error:', error);
        const errorData = {
            json: { success: false, message: 'Something went wrong. Please try again.' }
        };
        return sendResponse(res, errorData, isJson);
    }
};



// Verify Email OTP for registration
const verifyEmailOtp = async (req, res) => {
    try {
        const { email, otp } = req.body;
        const isJson = isJsonRequest(req);
        
        if (!email || !otp) {
            const errorData = {
                json: { success: false, message: 'Email and OTP are required' }
            };
            return sendResponse(res, errorData, isJson);
        }
        
        // Check if we have a pending registration in session
        if (req.session.pendingRegistration && req.session.pendingRegistration.email === email) {
            const pending = req.session.pendingRegistration;
            
            // Check if email OTP is already verified
            if (pending.emailVerified) {
                const successData = {
                    json: { success: true, message: 'Email already verified' }
                };
                return sendResponse(res, successData, isJson);
            }
            
            // Verify email OTP
            if (!otpService.verifyOTP(otp, pending.emailOtp) || otpService.isOTPExpired(pending.emailOtpExpiry)) {
                const errorData = {
                    json: { success: false, message: 'Invalid or expired OTP' }
                };
                return sendResponse(res, errorData, isJson);
            }
            
            // Mark email as verified in session
            req.session.pendingRegistration.emailVerified = true;
            console.log('✅ Email OTP verified for pending registration:', email);
            
            // Check if both OTPs are verified
            const bothVerified = pending.emailVerified && pending.phoneVerified;
            
            if (bothVerified) {
                // Create the user account now that both OTPs are verified
                const userData = {
                    name: pending.name,
                    email: pending.email,
                    phone: pending.phone,
                    password: pending.password,
                    branch: pending.branch,
                    year: pending.year
                };
                
                const newUser = mockRegister(userData);
                
                // Clear pending registration
                delete req.session.pendingRegistration;
                
                console.log('✅ Mock user account created after dual verification:', newUser.email);
            }
            
            const successData = {
                json: { 
                    success: true, 
                    message: 'Email verified successfully! Registration completed.',
                    redirectUrl: '/login'
                }
            };
            return sendResponse(res, successData, isJson);
        }
        
        // Try database verification
        try {
            // Get user from database
            const [users] = await pool.execute(
                'SELECT * FROM users WHERE email = ? AND otp_type = "registration"',
                [email]
            );
            
            if (users.length === 0) {
                const errorData = {
                    json: { success: false, message: 'Invalid verification session' }
                };
                return sendResponse(res, errorData, isJson);
            }
            
            const user = users[0];
            
            // Check if email OTP is already verified
            if (user.email_otp_verified) {
                const successData = {
                    json: { success: true, message: 'Email already verified' }
                };
                return sendResponse(res, successData, isJson);
            }
            
            // Verify email OTP
            if (!otpService.verifyOTP(otp, user.email_otp_code) || otpService.isOTPExpired(user.email_otp_expires)) {
                const errorData = {
                    json: { success: false, message: 'Invalid or expired OTP' }
                };
                return sendResponse(res, errorData, isJson);
            }
            
            // Update email verification status and complete registration in one query
            await pool.execute(
                'UPDATE users SET email_otp_verified = TRUE, email_verified = TRUE, registration_completed = TRUE WHERE id = ?',
                [user.id]
            );
            
            console.log('✅ Email OTP verified and registration completed for user:', email);
            
            // Email verification completed, redirect to login
            const successData = {
                json: { 
                    success: true, 
                    message: 'Email verified successfully',
                    bothVerified: true,
                    redirectUrl: '/login',
                    loginMessage: 'Registration completed successfully! You can now login with your credentials.'
                }
            };
            return sendResponse(res, successData, isJson);
            
        } catch (dbError) {
            const errorData = {
                json: { success: false, message: 'No valid verification session found' }
            };
            return sendResponse(res, errorData, isJson);
        }
        
    } catch (error) {
        console.error('❌ Email OTP verification error:', error);
        const errorData = {
            json: { success: false, message: 'Something went wrong. Please try again.' }
        };
        return sendResponse(res, errorData, isJsonRequest(req));
    }
};

// Verify Phone OTP for registration
const verifyPhoneOtp = async (req, res) => {
    try {
        const { email, otp } = req.body;
        const isJson = isJsonRequest(req);
        
        if (!email || !otp) {
            const errorData = {
                json: { success: false, message: 'Email and OTP are required' }
            };
            return sendResponse(res, errorData, isJson);
        }
        
        // Check if we have a pending registration in session
        if (req.session.pendingRegistration && req.session.pendingRegistration.email === email) {
            const pending = req.session.pendingRegistration;
            
            // Check if phone OTP is already verified
            if (pending.phoneVerified) {
                const successData = {
                    json: { success: true, message: 'Phone already verified' }
                };
                return sendResponse(res, successData, isJson);
            }
            
            // Verify phone OTP
            if (!smsOtpService.verifyOtp(otp, pending.phoneOtp) || smsOtpService.isOtpExpired(pending.phoneOtpExpiry)) {
                const errorData = {
                    json: { success: false, message: 'Invalid or expired OTP' }
                };
                return sendResponse(res, errorData, isJson);
            }
            
            // Mark phone as verified in session
            req.session.pendingRegistration.phoneVerified = true;
            console.log('✅ Phone OTP verified for pending registration:', email);
            
            // Check if both OTPs are verified
            const bothVerified = pending.emailVerified && pending.phoneVerified;
            
            if (bothVerified) {
                // Create the user account now that both OTPs are verified
                const userData = {
                    name: pending.name,
                    email: pending.email,
                    phone: pending.phone,
                    password: pending.password,
                    branch: pending.branch,
                    year: pending.year
                };
                
                const newUser = mockRegister(userData);
                
                // Clear pending registration
                delete req.session.pendingRegistration;
                
                console.log('✅ Mock user account created after dual verification:', newUser.email);
            }
            
            const successData = {
                json: { 
                    success: true, 
                    message: 'Phone verified successfully',
                    bothVerified: bothVerified,
                    redirectUrl: bothVerified ? '/login' : null,
                    loginMessage: bothVerified ? 'Registration completed successfully! You can now login with your credentials.' : null
                }
            };
            return sendResponse(res, successData, isJson);
        }
        
        // Try database verification - Get user from database
        const [users] = await pool.execute(
            'SELECT * FROM users WHERE email = ? AND otp_type = "registration"',
            [email]
        );
        
        if (users.length === 0) {
            const errorData = {
                json: { success: false, message: 'Invalid verification session' }
            };
            return sendResponse(res, errorData, isJson);
        }
        
        const user = users[0];
        
        // Check if phone OTP is already verified
        if (user.phone_otp_verified) {
            const successData = {
                json: { success: true, message: 'Phone already verified' }
            };
            return sendResponse(res, successData, isJson);
        }
        
        // Verify phone OTP
        if (!smsOtpService.verifyOtp(otp, user.phone_otp_code) || smsOtpService.isOtpExpired(user.phone_otp_expires)) {
            const errorData = {
                json: { success: false, message: 'Invalid or expired OTP' }
            };
            return sendResponse(res, errorData, isJson);
        }
        
        // Update phone verification status
        await pool.execute(
            'UPDATE users SET phone_otp_verified = TRUE, phone_verified = TRUE WHERE id = ?',
            [user.id]
        );
        
        console.log('✅ Phone OTP verified for user:', email);
        
        // Check if both OTPs are verified
        const [updatedUser] = await pool.execute(
            'SELECT email_otp_verified, phone_otp_verified FROM users WHERE id = ?',
            [user.id]
        );
        
        const bothVerified = updatedUser[0].email_otp_verified && updatedUser[0].phone_otp_verified;
        
        if (bothVerified) {
            // Mark registration as completed
            await pool.execute(
                'UPDATE users SET registration_completed = TRUE WHERE id = ?',
                [user.id]
            );
        }
        
        const successData = {
            json: { 
                success: true, 
                message: 'Phone verified successfully',
                bothVerified: bothVerified,
                redirectUrl: bothVerified ? '/login' : null,
                loginMessage: bothVerified ? 'Registration completed successfully! You can now login with your credentials.' : null
            }
        };
        return sendResponse(res, successData, isJson);
        
    } catch (error) {
        console.error('❌ Phone OTP verification error:', error);
        const errorData = {
            json: { success: false, message: 'Something went wrong. Please try again.' }
        };
        return sendResponse(res, errorData, isJson);
    }
};

// Resend Email OTP
const resendEmailOtp = async (req, res) => {
    try {
        const { email } = req.body;
        const isJson = isJsonRequest(req);
        
        // Get user from database 
        const [users] = await pool.execute(
            'SELECT * FROM users WHERE email = ? AND (otp_type = "registration" OR otp_type IS NULL) AND (email_otp_verified = FALSE OR email_otp_verified IS NULL) AND registration_completed = FALSE',
            [email]
        );
        
        if (users.length === 0) {
            const errorData = {
                json: { success: false, message: 'Invalid verification session or email already verified' }
            };
            return sendResponse(res, errorData, isJson);
        }
        
        const user = users[0];
        
        // Generate new OTP
        const newOtp = otpService.generateOTP();
        const otpExpiry = otpService.getOTPExpiry();
        const hashedOtp = otpService.hashOTP(newOtp);
        
        // Update OTP in database
        await pool.execute(
            'UPDATE users SET email_otp_code = ?, email_otp_expires = ? WHERE id = ?',
            [hashedOtp, otpExpiry, user.id]
        );
        
        // Send new OTP
        await otpService.sendRegistrationOTP(email, user.name, newOtp);
        
        const successData = {
            json: { success: true, message: 'New OTP sent to your email' }
        };
        return sendResponse(res, successData, isJson);
        
    } catch (error) {
        console.error('❌ Resend email OTP error:', error);
        const errorData = {
            json: { success: false, message: 'Failed to resend OTP. Please try again.' }
        };
        return sendResponse(res, errorData, isJson);
    }
};

// Resend Phone OTP
const resendPhoneOtp = async (req, res) => {
    try {
        const { email } = req.body;
        const isJson = isJsonRequest(req);
        
        // Get user from database
        const [users] = await pool.execute(
            'SELECT * FROM users WHERE email = ? AND otp_type = "registration" AND phone_otp_verified = FALSE',
            [email]
        );
        
        if (users.length === 0) {
            const errorData = {
                json: { success: false, message: 'Invalid verification session or phone already verified' }
            };
            return sendResponse(res, errorData, isJson);
        }
        
        const user = users[0];
        
        // Generate new OTP
        const newOtp = smsOtpService.generateOtp();
        const otpExpiry = otpService.getOTPExpiry();
        const hashedOtp = smsOtpService.hashOtp(newOtp);
        
        // Update OTP in database
        await pool.execute(
            'UPDATE users SET phone_otp_code = ?, phone_otp_expires = ? WHERE id = ?',
            [hashedOtp, otpExpiry, user.id]
        );
        
        // Send new OTP
        await smsOtpService.sendOtpSms(user.phone, newOtp);
        
        const successData = {
            json: { success: true, message: 'New OTP sent to your phone' }
        };
        return sendResponse(res, successData, isJson);
        
    } catch (error) {
        console.error('❌ Resend phone OTP error:', error);
        const errorData = {
            json: { success: false, message: 'Failed to resend OTP. Please try again.' }
        };
        return sendResponse(res, errorData, isJson);
    }
};

module.exports = {
    registerUser,
    loginUser,
    adminLogin,
    logoutUser,
    forgotPassword,
    resetPassword,
    verifyEmail,
    resendVerification,
    verifyOTP,
    resendOTP,
    resetPasswordWithOTP,
    verifyEmailOtp,
    verifyPhoneOtp,
    resendEmailOtp,
    resendPhoneOtp
};