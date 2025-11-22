// Theme Toggle Functionality
function toggleTheme() {
    const body = document.body;
    const themeToggle = document.querySelector('.theme-toggle i');
    
    if (body.hasAttribute('data-theme') && body.getAttribute('data-theme') === 'light') {
        body.removeAttribute('data-theme');
        themeToggle.className = 'fas fa-moon';
        localStorage.setItem('theme', 'dark');
    } else {
        body.setAttribute('data-theme', 'light');
        themeToggle.className = 'fas fa-sun';
        localStorage.setItem('theme', 'light');
    }
}

// Load saved theme on page load
document.addEventListener('DOMContentLoaded', function() {
    // Clear any existing theme and ensure dark mode by default
    document.body.removeAttribute('data-theme');
    const themeToggle = document.querySelector('.theme-toggle i');
    themeToggle.className = 'fas fa-moon';
    
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'light') {
        document.body.setAttribute('data-theme', 'light');
        themeToggle.className = 'fas fa-sun';
    }
    
    // Initialize form validation and interactions
    initializeAuthForms();
    
    // Add animation to auth card
    const authCard = document.querySelector('.auth-card');
    if (authCard) {
        authCard.style.opacity = '0';
        authCard.style.transform = 'translateY(30px)';
        
        setTimeout(() => {
            authCard.style.opacity = '1';
            authCard.style.transform = 'translateY(0)';
            authCard.style.transition = 'all 0.5s ease';
        }, 100);
    }
});

// Initialize authentication form functionality
function initializeAuthForms() {
    // Password visibility toggle
    const passwordInputs = document.querySelectorAll('input[type="password"]');
    passwordInputs.forEach(input => {
        const toggleBtn = input.parentNode.querySelector('.toggle-password');
        if (toggleBtn) {
            toggleBtn.addEventListener('click', () => {
                togglePasswordVisibility(input.id);
            });
        }
    });
    
    // Password strength checker for register page
    const passwordInput = document.getElementById('password');
    if (passwordInput && document.querySelector('.password-strength')) {
        passwordInput.addEventListener('input', checkPasswordStrength);
    }
    
    // Form submission handlers
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
    
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
    }
    
    const adminLoginForm = document.getElementById('adminLoginForm');
    if (adminLoginForm) {
        adminLoginForm.addEventListener('submit', handleAdminLogin);
    }
    
    // Confirm password validation for register page
    const confirmPasswordInput = document.getElementById('confirmPassword');
    if (confirmPasswordInput) {
        confirmPasswordInput.addEventListener('input', validatePasswordMatch);
    }
}

// Toggle password visibility
function togglePasswordVisibility(inputId) {
    console.log('Toggle called for:', inputId); // Debug log
    const input = document.getElementById(inputId);
    if (!input) {
        console.error('Input not found:', inputId);
        return;
    }
    
    const toggleBtn = input.parentElement.querySelector('.toggle-password');
    if (!toggleBtn) {
        console.error('Toggle button not found for:', inputId);
        return;
    }
    
    const toggleIcon = toggleBtn.querySelector('i');
    if (!toggleIcon) {
        console.error('Toggle icon not found for:', inputId);
        return;
    }
    
    if (input.type === 'password') {
        input.type = 'text';
        toggleIcon.className = 'fas fa-eye-slash';
        console.log('Password shown');
    } else {
        input.type = 'password';
        toggleIcon.className = 'fas fa-eye';
        console.log('Password hidden');
    }
}

// Check password strength
function checkPasswordStrength() {
    const password = document.getElementById('password').value;
    const strengthFill = document.querySelector('.strength-fill');
    const strengthText = document.querySelector('.strength-text');
    
    let strength = 0;
    let strengthLabel = 'Very Weak';
    
    // Check password criteria
    if (password.length >= 8) strength += 20;
    if (/[a-z]/.test(password)) strength += 20;
    if (/[A-Z]/.test(password)) strength += 20;
    if (/[0-9]/.test(password)) strength += 20;
    if (/[^a-zA-Z0-9]/.test(password)) strength += 20;
    
    // Update strength indicator
    strengthFill.style.width = strength + '%';
    
    if (strength >= 80) {
        strengthLabel = 'Very Strong';
        strengthFill.style.background = '#10b981';
    } else if (strength >= 60) {
        strengthLabel = 'Strong';
        strengthFill.style.background = '#f59e0b';
    } else if (strength >= 40) {
        strengthLabel = 'Medium';
        strengthFill.style.background = '#f59e0b';
    } else if (strength >= 20) {
        strengthLabel = 'Weak';
        strengthFill.style.background = '#ef4444';
    } else {
        strengthLabel = 'Very Weak';
        strengthFill.style.background = '#ef4444';
    }
    
    strengthText.textContent = `Password strength: ${strengthLabel}`;
}

// Validate password match
function validatePasswordMatch() {
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const confirmInput = document.getElementById('confirmPassword');
    
    if (confirmPassword && password !== confirmPassword) {
        confirmInput.style.borderColor = 'var(--error-color)';
        showFieldError(confirmInput, 'Passwords do not match');
    } else {
        confirmInput.style.borderColor = 'var(--success-color)';
        hideFieldError(confirmInput);
    }
}

// Show field validation error
function showFieldError(input, message) {
    hideFieldError(input); // Remove existing error first
    
    const errorDiv = document.createElement('div');
    errorDiv.className = 'field-error';
    errorDiv.textContent = message;
    errorDiv.style.cssText = `
        color: var(--error-color);
        font-size: 0.8rem;
        margin-top: 0.25rem;
        display: flex;
        align-items: center;
        gap: 0.25rem;
    `;
    errorDiv.innerHTML = `<i class="fas fa-exclamation-circle"></i> ${message}`;
    
    input.parentNode.parentNode.appendChild(errorDiv);
}

// Hide field validation error
function hideFieldError(input) {
    const existingError = input.parentNode.parentNode.querySelector('.field-error');
    if (existingError) {
        existingError.remove();
    }
}

// Handle login form submission
function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const remember = document.getElementById('remember').checked;
    
    // Basic validation
    if (!email || !password) {
        showNotification('Please fill in all fields', 'error');
        return;
    }
    
    // Show loading state
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Signing In...';
    submitBtn.disabled = true;
    
    // Send login request to server
    fetch('/login', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password, remember })
    })
    .then(response => {
        if (response.ok) {
            return response.json().catch(() => {
                // If it's not JSON, it's likely a redirect
                window.location.href = '/';
                return {};
            });
        } else {
            return response.json();
        }
    })
    .then(data => {
        if (data.success !== false) {
            showNotification('Login successful! Redirecting...', 'success');
            setTimeout(() => {
                window.location.href = data.redirect || '/';
            }, 1500);
        } else if (data.requiresVerification && data.redirectUrl) {
            // User needs to complete dual OTP verification
            showNotification(data.error || 'Please complete your registration verification.', 'warning');
            setTimeout(() => {
                window.location.href = data.redirectUrl;
            }, 2000);
        } else {
            showNotification(data.error || 'Invalid credentials. Please try again.', 'error');
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        }
    })
    .catch(error => {
        console.error('Login error:', error);
        showNotification('An error occurred. Please try again.', 'error');
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    });
}

// Handle register form submission
function handleRegister(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData);
    
    // Validation
    if (!validateRegistrationForm(data)) {
        return;
    }
    
    // Show loading state
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating Account...';
    submitBtn.disabled = true;
    
    // Send registration request to server
    fetch('/register', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
    })
    .then(response => {
        if (response.ok) {
            return response.json().catch(() => {
                // If it's not JSON, assume success
                return { success: true };
            });
        } else {
            return response.json();
        }
    })
    .then(data => {
        if (data.success !== false) {
            // Check for any redirect URL
            if (data.redirectUrl) {
                // Add email parameter if available
                let redirectUrl = data.redirectUrl;
                if (data.email) {
                    redirectUrl += `?email=${encodeURIComponent(data.email)}`;
                }
                
                showNotification('Registration successful! Redirecting to verification...', 'success');
                setTimeout(() => {
                    window.location.href = redirectUrl;
                }, 1500);
            } else {
                showNotification('Account created successfully! Please login.', 'success');
                setTimeout(() => {
                    window.location.href = '/login';
                }, 1500);
            }
        } else {
            showNotification(data.error || 'Registration failed. Please try again.', 'error');
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        }
    })
    .catch(error => {
        console.error('Registration error:', error);
        showNotification('An error occurred. Please try again.', 'error');
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    });
}

// Handle admin login form submission
function handleAdminLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const adminCode = document.getElementById('adminCode').value;
    
    // Basic validation
    if (!email || !password || !adminCode) {
        showNotification('Please fill in all fields', 'error');
        return;
    }
    
    // Show loading state
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Verifying...';
    submitBtn.disabled = true;
    
    // Send admin login request to server
    fetch('/admin-login', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password, adminCode })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showNotification('Admin login successful! Redirecting to dashboard...', 'success');
            setTimeout(() => {
                window.location.href = data.redirect || '/admin';
            }, 1500);
        } else {
            showNotification(data.message || 'Invalid admin credentials. Please check your details.', 'error');
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        }
    })
    .catch(error => {
        console.error('Admin login error:', error);
        showNotification('Login failed. Please try again.', 'error');
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    });
}

// Validate registration form
function validateRegistrationForm(data) {
    const { firstName, lastName, email, studentId, phone, branch, year, password, confirmPassword, terms } = data;
    
    // Check required fields
    if (!firstName || !lastName || !email || !studentId || !phone || !branch || !year || !password || !confirmPassword) {
        showNotification('Please fill in all required fields', 'error');
        return false;
    }
    
    // Check email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        showNotification('Please enter a valid email address', 'error');
        return false;
    }
    
    // Check password match
    if (password !== confirmPassword) {
        showNotification('Passwords do not match', 'error');
        return false;
    }
    
    // Check password strength (minimum requirements)
    if (password.length < 6) {
        showNotification('Password must be at least 6 characters long', 'error');
        return false;
    }
    
    // Check terms acceptance
    if (!terms) {
        showNotification('Please accept the Terms & Conditions', 'error');
        return false;
    }
    
    return true;
}

// Fill demo credentials
function fillDemoCredentials() {
    document.getElementById('email').value = 'student@college.edu';
    document.getElementById('password').value = 'student123';
    
    showNotification('Demo credentials filled!', 'info');
}

// Fill admin demo credentials
function fillAdminDemoCredentials() {
    document.getElementById('email').value = 'admin@college.edu';
    document.getElementById('password').value = 'admin123';
    document.getElementById('adminCode').value = 'PULSE2025';
    
    showNotification('Admin demo credentials filled!', 'info');
}

// Show notification utility
function showNotification(message, type = 'info') {
    console.log('🔔 Showing notification:', message, 'Type:', type);
    
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    
    // Add inline styles to ensure it works
    notification.style.cssText = `
        position: fixed !important;
        top: 90px !important;
        right: 20px !important;
        background: var(--bg-secondary) !important;
        color: var(--text-primary) !important;
        padding: 1rem 1.5rem !important;
        border-radius: 0.5rem !important;
        box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.3) !important;
        border: 1px solid var(--border-color) !important;
        z-index: 999999 !important;
        transform: translateX(400px) !important;
        transition: transform 0.3s ease !important;
        min-width: 250px !important;
        max-width: 300px !important;
        font-weight: 500 !important;
        display: block !important;
        visibility: visible !important;
        opacity: 1 !important;
    `;
    
    if (type === 'success') {
        notification.style.borderLeft = '4px solid var(--success-color) !important';
        notification.style.background = 'rgba(16, 185, 129, 0.15) !important';
        notification.innerHTML = `<i class="fas fa-check-circle" style="color: var(--success-color); margin-right: 8px;"></i>${message}`;
    } else if (type === 'error') {
        notification.style.borderLeft = '4px solid var(--error-color) !important';
        notification.style.background = 'rgba(239, 68, 68, 0.15) !important';
        notification.innerHTML = `<i class="fas fa-exclamation-circle" style="color: var(--error-color); margin-right: 8px;"></i>${message}`;
    } else {
        notification.style.borderLeft = '4px solid var(--accent-color) !important';
        notification.style.background = 'rgba(59, 130, 246, 0.15) !important';
        notification.innerHTML = `<i class="fas fa-info-circle" style="color: var(--accent-color); margin-right: 8px;"></i>${message}`;
    }
    
    console.log('🎯 Notification element created:', notification);
    
    document.body.appendChild(notification);
    console.log('📌 Notification added to DOM');
    
    setTimeout(() => {
        console.log('🎬 Animating notification in');
        notification.style.transform = 'translateX(0) !important';
    }, 200);
    
    setTimeout(() => {
        console.log('🎬 Animating notification out');
        notification.style.transform = 'translateX(400px) !important';
        setTimeout(() => {
            if (document.body.contains(notification)) {
                console.log('🗑️ Removing notification from DOM');
                document.body.removeChild(notification);
            }
        }, 300);
    }, 6000);
}

// Real-time form validation
document.addEventListener('input', function(e) {
    if (e.target.matches('input[type="email"]')) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (e.target.value && !emailRegex.test(e.target.value)) {
            e.target.style.borderColor = 'var(--error-color)';
            showFieldError(e.target, 'Please enter a valid email address');
        } else {
            e.target.style.borderColor = 'var(--border-color)';
            hideFieldError(e.target);
        }
    }
    
    if (e.target.matches('input[required]')) {
        if (e.target.value.trim()) {
            e.target.style.borderColor = 'var(--success-color)';
            hideFieldError(e.target);
        } else {
            e.target.style.borderColor = 'var(--error-color)';
        }
    }
});

// Test notification function (for debugging)
function testNotification() {
    console.log('🧪 Testing notification system');
    showNotification('This is a test notification!', 'success');
}

// Make test function available globally for browser console testing
window.testNotification = testNotification;

// Handle logout
function handleLogout() {
    console.log('🚪 Logout button clicked');
    
    // Show confirmation dialog
    if (confirm('Are you sure you want to logout?')) {
        console.log('✅ User confirmed logout');
        // Show loading notification
        showNotification('Logging out...', 'info');
        
        console.log('📤 Sending logout request to server...');
        // Send logout request to server
        fetch('/logout', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            }
        })
        .then(response => {
            console.log('📥 Logout response status:', response.status);
            if (response.ok) {
                return response.json().catch(() => {
                    console.log('📄 Response is not JSON, assuming success');
                    return { success: true };
                });
            } else {
                throw new Error(`Logout failed with status: ${response.status}`);
            }
        })
        .then(data => {
            console.log('📊 Logout response data:', data);
            console.log('🎉 Showing logout success notification');
            
            // Show both notification and alert for testing
            showNotification('Logout successful! Redirecting...', 'success');
            alert('Logout successful! Redirecting to login page...');
            
            setTimeout(() => {
                console.log('🔄 Redirecting to login page...');
                window.location.href = '/login';
            }, 1500);
        })
        .catch(error => {
            console.error('❌ Logout error:', error);
            console.log('🎉 Showing logout success notification (fallback)');
            // Even if there's an error, still redirect to login
            showNotification('Logout successful! Redirecting...', 'success');
            setTimeout(() => {
                console.log('🔄 Redirecting to login page after error...');
                window.location.href = '/login';
            }, 2500);
        });
    } else {
        console.log('❌ User cancelled logout');
    }
}

// Make functions globally accessible
window.handleLogout = handleLogout;
window.toggleTheme = toggleTheme;