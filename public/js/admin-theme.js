// Admin Theme Toggle Functionality

function toggleAdminTheme() {
    const body = document.body;
    const isLightTheme = body.classList.contains('admin-light-theme');
    
    if (isLightTheme) {
        // Switch to dark theme
        body.classList.remove('admin-light-theme');
        localStorage.setItem('admin-theme', 'dark');
        
        // Update theme toggle icon if exists
        updateThemeIcon('dark');
    } else {
        // Switch to light theme
        body.classList.add('admin-light-theme');
        localStorage.setItem('admin-theme', 'light');
        
        // Update theme toggle icon if exists
        updateThemeIcon('light');
    }
}

function updateThemeIcon(theme) {
    const themeIcon = document.querySelector('#theme-toggle-icon');
    if (themeIcon) {
        if (theme === 'light') {
            themeIcon.className = 'fas fa-moon';
        } else {
            themeIcon.className = 'fas fa-sun';
        }
    }
}

function initializeAdminTheme() {
    const savedTheme = localStorage.getItem('admin-theme');
    const body = document.body;
    
    // Default is dark theme (original design)
    if (savedTheme === 'light') {
        body.classList.add('admin-light-theme');
        updateThemeIcon('light');
    } else {
        // Keep original dark theme as default
        body.classList.remove('admin-light-theme');
        updateThemeIcon('dark');
        // Ensure dark is set in localStorage if not set
        if (!savedTheme) {
            localStorage.setItem('admin-theme', 'dark');
        }
    }
}

// Initialize theme on page load
document.addEventListener('DOMContentLoaded', function() {
    initializeAdminTheme();
});

// Also initialize immediately if DOM is already loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeAdminTheme);
} else {
    initializeAdminTheme();
}