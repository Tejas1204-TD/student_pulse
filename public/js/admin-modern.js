// Modern Admin Panel JavaScript

// Sidebar Toggle Function
function toggleSidebar() {
    const sidebar = document.getElementById('adminSidebar');
    const isMobile = window.innerWidth <= 1024;
    
    if (isMobile) {
        sidebar.classList.toggle('open');
    } else {
        sidebar.classList.toggle('collapsed');
    }
    
    // Save sidebar state
    const isCollapsed = sidebar.classList.contains('collapsed');
    const isOpen = sidebar.classList.contains('open');
    localStorage.setItem('admin-sidebar-collapsed', isCollapsed);
    localStorage.setItem('admin-sidebar-open', isOpen);
}

// Initialize Sidebar State
function initializeSidebar() {
    const sidebar = document.getElementById('adminSidebar');
    const isMobile = window.innerWidth <= 1024;
    
    if (isMobile) {
        // On mobile, check if sidebar should be open
        const isOpen = localStorage.getItem('admin-sidebar-open') === 'true';
        if (isOpen) {
            sidebar.classList.add('open');
        }
    } else {
        // On desktop, check if sidebar should be collapsed
        const isCollapsed = localStorage.getItem('admin-sidebar-collapsed') === 'true';
        if (isCollapsed) {
            sidebar.classList.add('collapsed');
        }
    }
}

// Close sidebar when clicking outside on mobile
function handleOutsideClick(event) {
    const sidebar = document.getElementById('adminSidebar');
    const isMobile = window.innerWidth <= 1024;
    
    if (isMobile && sidebar.classList.contains('open')) {
        if (!sidebar.contains(event.target) && !event.target.closest('.mobile-menu-btn')) {
            sidebar.classList.remove('open');
            localStorage.setItem('admin-sidebar-open', false);
        }
    }
}

// Handle window resize
function handleResize() {
    const sidebar = document.getElementById('adminSidebar');
    const isMobile = window.innerWidth <= 1024;
    
    if (isMobile) {
        // Switch to mobile mode
        sidebar.classList.remove('collapsed');
        if (!sidebar.classList.contains('open')) {
            sidebar.classList.remove('open');
        }
    } else {
        // Switch to desktop mode
        sidebar.classList.remove('open');
        const isCollapsed = localStorage.getItem('admin-sidebar-collapsed') === 'true';
        if (isCollapsed) {
            sidebar.classList.add('collapsed');
        }
    }
}

// Smooth page transitions
function addPageTransitions() {
    const navLinks = document.querySelectorAll('.nav-link');
    
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            if (this.href && this.href !== window.location.href) {
                e.preventDefault();
                
                // Add loading state
                this.style.opacity = '0.7';
                this.style.pointerEvents = 'none';
                
                // Navigate after small delay for visual feedback
                setTimeout(() => {
                    window.location.href = this.href;
                }, 150);
            }
        });
    });
}

// Auto-dismiss alerts
function initializeAlerts() {
    const alerts = document.querySelectorAll('.alert');
    
    alerts.forEach(alert => {
        // Auto dismiss after 5 seconds
        setTimeout(() => {
            if (alert.parentNode) {
                alert.style.animation = 'slideInDown 0.3s ease reverse';
                setTimeout(() => {
                    alert.remove();
                }, 300);
            }
        }, 5000);
    });
}

// Enhanced theme toggle with animations
function toggleAdminTheme() {
    const body = document.body;
    const isLightTheme = body.classList.contains('admin-light-theme');
    const themeIcon = document.querySelector('#theme-toggle-icon');
    
    // Add transition class for smooth theme change
    body.style.transition = 'all 0.3s ease';
    
    if (isLightTheme) {
        // Switch to dark theme
        body.classList.remove('admin-light-theme');
        localStorage.setItem('admin-theme', 'dark');
        if (themeIcon) {
            themeIcon.className = 'fas fa-sun';
        }
    } else {
        // Switch to light theme
        body.classList.add('admin-light-theme');
        localStorage.setItem('admin-theme', 'light');
        if (themeIcon) {
            themeIcon.className = 'fas fa-moon';
        }
    }
    
    // Remove transition class after animation
    setTimeout(() => {
        body.style.transition = '';
    }, 300);
}

// Initialize theme
function initializeAdminTheme() {
    const savedTheme = localStorage.getItem('admin-theme');
    const body = document.body;
    const themeIcon = document.querySelector('#theme-toggle-icon');
    
    if (savedTheme === 'light') {
        body.classList.add('admin-light-theme');
        if (themeIcon) {
            themeIcon.className = 'fas fa-moon';
        }
    } else {
        body.classList.remove('admin-light-theme');
        if (themeIcon) {
            themeIcon.className = 'fas fa-sun';
        }
        if (!savedTheme) {
            localStorage.setItem('admin-theme', 'dark');
        }
    }
}

// Add loading states to buttons
function addButtonLoadingStates() {
    const buttons = document.querySelectorAll('button[type="submit"], .btn-primary');
    
    buttons.forEach(button => {
        button.addEventListener('click', function() {
            if (this.type === 'submit' || this.classList.contains('btn-primary')) {
                const originalText = this.innerHTML;
                this.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Loading...';
                this.disabled = true;
                
                // Re-enable after 3 seconds (fallback)
                setTimeout(() => {
                    this.innerHTML = originalText;
                    this.disabled = false;
                }, 3000);
            }
        });
    });
}

// Initialize everything when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    initializeSidebar();
    initializeAdminTheme();
    initializeAlerts();
    addPageTransitions();
    addButtonLoadingStates();
});

// Event listeners
window.addEventListener('resize', handleResize);
document.addEventListener('click', handleOutsideClick);

// Keyboard shortcuts
document.addEventListener('keydown', function(e) {
    // Toggle sidebar with Ctrl+B
    if (e.ctrlKey && e.key === 'b') {
        e.preventDefault();
        toggleSidebar();
    }
    
    // Toggle theme with Ctrl+Shift+T
    if (e.ctrlKey && e.shiftKey && e.key === 'T') {
        e.preventDefault();
        toggleAdminTheme();
    }
});

// Add smooth scrolling
document.documentElement.style.scrollBehavior = 'smooth';