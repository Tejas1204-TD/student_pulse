// Modern Admin Panel JavaScript

// Global Variables
let currentSection = 'dashboard';
let sidebarCollapsed = false;
let isDarkTheme = true;

// Initialize Admin Panel
document.addEventListener('DOMContentLoaded', function() {
    initializeTheme();
    initializeSidebar();
    initializeCounters();
    initializeNotifications();
    initializeSearch();
    showSection('dashboard');
});

// Theme Management
function initializeTheme() {
    const savedTheme = localStorage.getItem('admin-theme') || 'dark';
    isDarkTheme = savedTheme === 'dark';
    document.body.setAttribute('data-theme', savedTheme);
    updateThemeIcon();
}

function toggleTheme() {
    isDarkTheme = !isDarkTheme;
    const newTheme = isDarkTheme ? 'dark' : 'light';
    document.body.setAttribute('data-theme', newTheme);
    localStorage.setItem('admin-theme', newTheme);
    updateThemeIcon();
    
    // Add smooth transition effect
    document.body.style.transition = 'all 0.3s ease';
    setTimeout(() => {
        document.body.style.transition = '';
    }, 300);
}

function updateThemeIcon() {
    const themeIcon = document.querySelector('.theme-toggle i');
    if (themeIcon) {
        themeIcon.className = isDarkTheme ? 'fas fa-sun' : 'fas fa-moon';
    }
}

// Sidebar Management
function initializeSidebar() {
    const sidebar = document.getElementById('sidebar');
    const mainContent = document.getElementById('mainContent');
    
    // Load saved sidebar state
    const savedState = localStorage.getItem('sidebar-collapsed');
    if (savedState === 'true') {
        toggleSidebar(false);
    }
}

function toggleSidebar(animate = true) {
    const sidebar = document.getElementById('sidebar');
    const mainContent = document.getElementById('mainContent');
    
    sidebarCollapsed = !sidebarCollapsed;
    
    if (animate) {
        sidebar.style.transition = 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)';
        mainContent.style.transition = 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)';
    }
    
    if (sidebarCollapsed) {
        sidebar.classList.add('collapsed');
    } else {
        sidebar.classList.remove('collapsed');
    }
    
    // Save state
    localStorage.setItem('sidebar-collapsed', sidebarCollapsed);
    
    // Remove transition after animation
    if (animate) {
        setTimeout(() => {
            sidebar.style.transition = '';
            mainContent.style.transition = '';
        }, 300);
    }
}

// Navigation Management
function showSection(sectionName) {
    // Update navigation state
    currentSection = sectionName;
    
    // Update active nav item
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });
    
    const activeNavLink = document.querySelector(`[onclick="showSection('${sectionName}')"]`);
    if (activeNavLink) {
        activeNavLink.parentElement.classList.add('active');
    }
    
    // Hide all sections
    document.querySelectorAll('.dashboard-content').forEach(section => {
        section.classList.add('hidden');
    });
    
    // Show target section
    const targetSection = document.getElementById(sectionName + 'Section');
    if (targetSection) {
        targetSection.classList.remove('hidden');
    }
    
    // Update page title
    updatePageTitle(sectionName);
    
    // Load section-specific data
    loadSectionData(sectionName);
}

function updatePageTitle(sectionName) {
    const pageTitle = document.querySelector('.page-title');
    if (!pageTitle) return;
    
    const titles = {
        dashboard: { icon: 'fas fa-tachometer-alt', text: 'Dashboard Overview' },
        students: { icon: 'fas fa-users', text: 'Student Management' },
        posts: { icon: 'fas fa-clipboard-list', text: 'Posts Management' },
        events: { icon: 'fas fa-calendar-alt', text: 'Events Management' },
        analytics: { icon: 'fas fa-chart-bar', text: 'Analytics & Reports' },
        settings: { icon: 'fas fa-cog', text: 'System Settings' }
    };
    
    const titleInfo = titles[sectionName] || titles.dashboard;
    pageTitle.innerHTML = `<i class="${titleInfo.icon}"></i> ${titleInfo.text}`;
}

// Counter Animation
function initializeCounters() {
    const counters = document.querySelectorAll('.stat-number[data-count]');
    
    const animateCounter = (counter) => {
        const target = parseInt(counter.getAttribute('data-count'));
        const duration = 2000; // 2 seconds
        const step = target / (duration / 16); // 60 FPS
        let current = 0;
        
        const updateCounter = () => {
            current += step;
            if (current >= target) {
                counter.textContent = target.toLocaleString();
                return;
            }
            counter.textContent = Math.floor(current).toLocaleString();
            requestAnimationFrame(updateCounter);
        };
        
        updateCounter();
    };
    
    // Use Intersection Observer for performance
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                animateCounter(entry.target);
                observer.unobserve(entry.target);
            }
        });
    });
    
    counters.forEach(counter => {
        observer.observe(counter);
    });
}

// Search Functionality
function initializeSearch() {
    const searchInput = document.querySelector('.header-search input');
    if (searchInput) {
        let searchTimeout;
        
        searchInput.addEventListener('input', function(e) {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                performSearch(e.target.value);
            }, 300);
        });
        
        searchInput.addEventListener('focus', function() {
            this.parentElement.style.transform = 'scale(1.02)';
        });
        
        searchInput.addEventListener('blur', function() {
            this.parentElement.style.transform = 'scale(1)';
        });
    }
}

function performSearch(query) {
    if (!query.trim()) return;
    
    console.log('Searching for:', query);
    // Implement search logic based on current section
    
    // Show search results notification
    showNotification(`Searching for "${query}"...`, 'info');
}

// Notification System
function initializeNotifications() {
    // Create notification container if it doesn't exist
    if (!document.querySelector('.notification-container')) {
        const container = document.createElement('div');
        container.className = 'notification-container';
        container.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            z-index: 10000;
            display: flex;
            flex-direction: column;
            gap: 10px;
        `;
        document.body.appendChild(container);
    }
}

function showNotification(message, type = 'info', duration = 3000) {
    const container = document.querySelector('.notification-container');
    if (!container) return;
    
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <i class="fas ${getNotificationIcon(type)}"></i>
            <span>${message}</span>
            <button class="notification-close" onclick="closeNotification(this)">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;
    
    notification.style.cssText = `
        background: var(--secondary-bg);
        border: 1px solid var(--border-color);
        border-left: 4px solid ${getNotificationColor(type)};
        border-radius: 8px;
        padding: 12px 16px;
        box-shadow: var(--shadow-lg);
        backdrop-filter: blur(10px);
        transform: translateX(100%);
        transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        max-width: 350px;
    `;
    
    container.appendChild(notification);
    
    // Animate in
    requestAnimationFrame(() => {
        notification.style.transform = 'translateX(0)';
    });
    
    // Auto remove
    if (duration > 0) {
        setTimeout(() => {
            closeNotification(notification.querySelector('.notification-close'));
        }, duration);
    }
}

function closeNotification(closeBtn) {
    const notification = closeBtn.closest('.notification');
    notification.style.transform = 'translateX(100%)';
    setTimeout(() => {
        notification.remove();
    }, 300);
}

function getNotificationIcon(type) {
    const icons = {
        success: 'fa-check-circle',
        error: 'fa-exclamation-triangle',
        warning: 'fa-exclamation-circle',
        info: 'fa-info-circle'
    };
    return icons[type] || icons.info;
}

function getNotificationColor(type) {
    const colors = {
        success: 'var(--success-color)',
        error: 'var(--error-color)',
        warning: 'var(--warning-color)',
        info: 'var(--accent-primary)'
    };
    return colors[type] || colors.info;
}

// Section Data Loading
function loadSectionData(sectionName) {
    switch (sectionName) {
        case 'dashboard':
            loadDashboardData();
            break;
        case 'students':
            loadStudentsData();
            break;
        case 'posts':
            loadPostsData();
            break;
        case 'events':
            loadEventsData();
            break;
        case 'analytics':
            loadAnalyticsData();
            break;
        case 'settings':
            loadSettingsData();
            break;
    }
}

function loadDashboardData() {
    // Simulate loading animation
    showLoadingState();
    
    setTimeout(() => {
        hideLoadingState();
        initializeCounters();
        showNotification('Dashboard data loaded successfully!', 'success', 2000);
    }, 500);
}

function loadStudentsData() {
    console.log('Loading students data...');
    showNotification('Loading student data...', 'info', 1000);
}

function loadPostsData() {
    console.log('Loading posts data...');
    showNotification('Loading posts data...', 'info', 1000);
}

function loadEventsData() {
    console.log('Loading events data...');
    showNotification('Loading events data...', 'info', 1000);
}

function loadAnalyticsData() {
    console.log('Loading analytics data...');
    showNotification('Loading analytics data...', 'info', 1000);
}

function loadSettingsData() {
    console.log('Loading settings data...');
    showNotification('Loading settings data...', 'info', 1000);
}

// Loading States
function showLoadingState() {
    const statsCards = document.querySelectorAll('.stat-card');
    statsCards.forEach(card => {
        card.style.opacity = '0.6';
        card.classList.add('loading');
    });
}

function hideLoadingState() {
    const statsCards = document.querySelectorAll('.stat-card');
    statsCards.forEach(card => {
        card.style.opacity = '1';
        card.classList.remove('loading');
    });
}

// Logout Functionality
function logout() {
    if (confirm('Are you sure you want to logout?')) {
        showNotification('Logging out...', 'info', 1000);
        setTimeout(() => {
            window.location.href = '/admin-login';
        }, 1000);
    }
}

// Mobile Responsive Handlers
function handleMobileMenu() {
    const sidebar = document.getElementById('sidebar');
    sidebar.classList.toggle('show');
}

// Quick Actions
function addStudent() {
    showNotification('Add Student functionality coming soon!', 'info');
}

function createEvent() {
    showNotification('Create Event functionality coming soon!', 'info');
}

function createAnnouncement() {
    showNotification('Create Announcement functionality coming soon!', 'info');
}

// Filter Functionality
function initializeFilters() {
    const filterChips = document.querySelectorAll('.filter-chip');
    filterChips.forEach(chip => {
        chip.addEventListener('click', function() {
            // Remove active class from all chips
            filterChips.forEach(c => c.classList.remove('active'));
            // Add active class to clicked chip
            this.classList.add('active');
            
            // Apply filter
            const filter = this.getAttribute('data-filter');
            applyFilter(filter);
        });
    });
}

function applyFilter(filter) {
    console.log('Applying filter:', filter);
    showNotification(`Filter applied: ${filter}`, 'info', 1500);
}

// Keyboard Shortcuts
document.addEventListener('keydown', function(e) {
    // Ctrl/Cmd + K for search
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        const searchInput = document.querySelector('.header-search input');
        if (searchInput) {
            searchInput.focus();
        }
    }
    
    // Ctrl/Cmd + B for sidebar toggle
    if ((e.ctrlKey || e.metaKey) && e.key === 'b') {
        e.preventDefault();
        toggleSidebar();
    }
    
    // Esc to close modals/notifications
    if (e.key === 'Escape') {
        // Close any open modals or notifications
        const notifications = document.querySelectorAll('.notification');
        notifications.forEach(notification => {
            const closeBtn = notification.querySelector('.notification-close');
            if (closeBtn) closeNotification(closeBtn);
        });
    }
});

// Auto-save preferences
function savePreferences() {
    const preferences = {
        theme: isDarkTheme ? 'dark' : 'light',
        sidebarCollapsed: sidebarCollapsed,
        currentSection: currentSection
    };
    localStorage.setItem('admin-preferences', JSON.stringify(preferences));
}

// Load preferences
function loadPreferences() {
    const saved = localStorage.getItem('admin-preferences');
    if (saved) {
        const preferences = JSON.parse(saved);
        // Apply saved preferences
        if (preferences.currentSection && preferences.currentSection !== 'dashboard') {
            showSection(preferences.currentSection);
        }
    }
}

// Initialize preferences on load
window.addEventListener('beforeunload', savePreferences);
window.addEventListener('load', loadPreferences);

// Performance monitoring
let performanceMetrics = {
    pageLoadTime: 0,
    sectionLoadTimes: {}
};

// Measure page load time
window.addEventListener('load', function() {
    performanceMetrics.pageLoadTime = performance.now();
    console.log(`Admin panel loaded in ${Math.round(performanceMetrics.pageLoadTime)}ms`);
});

// Export functions for global use
window.toggleSidebar = toggleSidebar;
window.toggleTheme = toggleTheme;
window.showSection = showSection;
window.logout = logout;
window.showNotification = showNotification;
window.closeNotification = closeNotification;