// Enhanced Admin Dashboard JavaScript

document.addEventListener('DOMContentLoaded', function() {
    initializeDashboard();
});

function initializeDashboard() {
    // Initialize mobile menu
    initializeMobileMenu();
    
    // Initialize notifications
    initializeNotifications();
    
    // Initialize card animations
    initializeCardAnimations();
    
    // Initialize tooltips
    initializeTooltips();
    
    // Auto-close notifications
    autoCloseNotifications();
}

// Mobile Menu Functionality
function initializeMobileMenu() {
    // Create mobile menu toggle button
    const topbar = document.querySelector('.admin-topbar');
    if (topbar && window.innerWidth <= 1024) {
        const mobileToggle = document.createElement('button');
        mobileToggle.className = 'mobile-menu-toggle';
        mobileToggle.innerHTML = '<i class="fas fa-bars"></i>';
        mobileToggle.addEventListener('click', toggleMobileMenu);
        
        // Insert at the beginning of topbar
        topbar.insertBefore(mobileToggle, topbar.firstChild);
    }
    
    // Handle window resize
    window.addEventListener('resize', handleResize);
}

function toggleMobileMenu() {
    const sidebar = document.querySelector('.admin-sidebar');
    if (sidebar) {
        sidebar.classList.toggle('show');
    }
}

function handleResize() {
    const sidebar = document.querySelector('.admin-sidebar');
    const mobileToggle = document.querySelector('.mobile-menu-toggle');
    
    if (window.innerWidth > 1024) {
        if (sidebar) sidebar.classList.remove('show');
        if (mobileToggle) mobileToggle.remove();
    } else if (!mobileToggle) {
        initializeMobileMenu();
    }
}

// Notification System
function initializeNotifications() {
    const notifications = document.querySelectorAll('.notification');
    notifications.forEach(notification => {
        // Add close functionality if not already present
        const closeBtn = notification.querySelector('.close-notification');
        if (closeBtn) {
            closeBtn.addEventListener('click', function() {
                closeNotification(notification);
            });
        }
    });
}

function closeNotification(notification) {
    notification.style.opacity = '0';
    notification.style.transform = 'translateX(100%)';
    setTimeout(() => {
        if (notification.parentNode) {
            notification.parentNode.removeChild(notification);
        }
    }, 300);
}

function autoCloseNotifications() {
    setTimeout(() => {
        document.querySelectorAll('.notification').forEach(notification => {
            closeNotification(notification);
        });
    }, 5000);
}

// Card Animations
function initializeCardAnimations() {
    // Animate stat cards on load
    const statCards = document.querySelectorAll('.modern-stat-card');
    statCards.forEach((card, index) => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(20px)';
        
        setTimeout(() => {
            card.style.transition = 'all 0.6s cubic-bezier(0.4, 0, 0.2, 1)';
            card.style.opacity = '1';
            card.style.transform = 'translateY(0)';
        }, index * 100);
    });
    
    // Animate post cards on load
    const postCards = document.querySelectorAll('.modern-post-card');
    postCards.forEach((card, index) => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(20px)';
        
        setTimeout(() => {
            card.style.transition = 'all 0.6s cubic-bezier(0.4, 0, 0.2, 1)';
            card.style.opacity = '1';
            card.style.transform = 'translateY(0)';
        }, (statCards.length * 100) + (index * 100));
    });
}

// Tooltip Functionality
function initializeTooltips() {
    const tooltipElements = document.querySelectorAll('[title]');
    
    tooltipElements.forEach(element => {
        let tooltip;
        
        element.addEventListener('mouseenter', function() {
            const title = this.getAttribute('title');
            if (!title) return;
            
            // Create tooltip
            tooltip = document.createElement('div');
            tooltip.className = 'custom-tooltip';
            tooltip.textContent = title;
            document.body.appendChild(tooltip);
            
            // Remove title to prevent default tooltip
            this.removeAttribute('title');
            this.setAttribute('data-original-title', title);
            
            // Position tooltip
            positionTooltip(this, tooltip);
        });
        
        element.addEventListener('mouseleave', function() {
            if (tooltip) {
                tooltip.remove();
                tooltip = null;
            }
            
            // Restore title
            const originalTitle = this.getAttribute('data-original-title');
            if (originalTitle) {
                this.setAttribute('title', originalTitle);
                this.removeAttribute('data-original-title');
            }
        });
    });
}

function positionTooltip(element, tooltip) {
    const rect = element.getBoundingClientRect();
    const tooltipRect = tooltip.getBoundingClientRect();
    
    tooltip.style.position = 'fixed';
    tooltip.style.top = (rect.top - tooltipRect.height - 8) + 'px';
    tooltip.style.left = (rect.left + (rect.width - tooltipRect.width) / 2) + 'px';
    tooltip.style.backgroundColor = '#1f2125';
    tooltip.style.color = '#ffffff';
    tooltip.style.padding = '8px 12px';
    tooltip.style.borderRadius = '6px';
    tooltip.style.fontSize = '12px';
    tooltip.style.fontWeight = '500';
    tooltip.style.zIndex = '10000';
    tooltip.style.pointerEvents = 'none';
    tooltip.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.3)';
}

// Stats Card Interactions
document.addEventListener('click', function(e) {
    const statCard = e.target.closest('.modern-stat-card');
    if (statCard) {
        const link = statCard.querySelector('.stat-link');
        if (link && e.target !== link) {
            // Navigate to the link if clicking on card but not on the arrow
            const href = link.getAttribute('href');
            if (href && !e.target.closest('.stat-link')) {
                window.location.href = href;
            }
        }
    }
});

// Post Card Actions
document.addEventListener('click', function(e) {
    if (e.target.matches('.action-btn.view-btn, .action-btn.view-btn *')) {
        e.preventDefault();
        showNotification('View functionality coming soon!', 'info');
    }
    
    if (e.target.matches('.action-btn.moderate-btn, .action-btn.moderate-btn *')) {
        e.preventDefault();
        showNotification('Moderation panel opening soon!', 'info');
    }
});

// Notification Helper
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    
    const icon = type === 'success' ? 'fa-check-circle' : 
                 type === 'error' ? 'fa-exclamation-circle' : 
                 type === 'warning' ? 'fa-exclamation-triangle' : 'fa-info-circle';
    
    notification.innerHTML = `
        <i class="fas ${icon}"></i>
        ${message}
        <button class="close-notification">
            <i class="fas fa-times"></i>
        </button>
    `;
    
    // Insert after topbar
    const topbar = document.querySelector('.admin-topbar');
    if (topbar && topbar.parentNode) {
        topbar.parentNode.insertBefore(notification, topbar.nextSibling);
    }
    
    // Add close functionality
    const closeBtn = notification.querySelector('.close-notification');
    closeBtn.addEventListener('click', () => closeNotification(notification));
    
    // Auto-close after 3 seconds
    setTimeout(() => closeNotification(notification), 3000);
}

// Smooth scrolling for internal links
document.addEventListener('click', function(e) {
    const link = e.target.closest('a[href^="#"]');
    if (link) {
        e.preventDefault();
        const targetId = link.getAttribute('href').substring(1);
        const targetElement = document.getElementById(targetId);
        if (targetElement) {
            targetElement.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    }
});

// Add loading states for navigation
document.addEventListener('click', function(e) {
    const navLink = e.target.closest('.nav-item[href]');
    if (navLink && !navLink.getAttribute('href').startsWith('#')) {
        navLink.style.opacity = '0.7';
        navLink.style.pointerEvents = 'none';
        
        // Re-enable after page load
        setTimeout(() => {
            navLink.style.opacity = '1';
            navLink.style.pointerEvents = 'auto';
        }, 2000);
    }
});

// Keyboard shortcuts
document.addEventListener('keydown', function(e) {
    // ESC to close mobile menu
    if (e.key === 'Escape') {
        const sidebar = document.querySelector('.admin-sidebar.show');
        if (sidebar) {
            sidebar.classList.remove('show');
        }
        
        // Close any open notifications
        document.querySelectorAll('.notification').forEach(notification => {
            closeNotification(notification);
        });
    }
    
    // Alt + M to toggle mobile menu
    if (e.altKey && e.key === 'm') {
        e.preventDefault();
        toggleMobileMenu();
    }
});

// Add custom styles for tooltip
const tooltipStyles = document.createElement('style');
tooltipStyles.textContent = `
    .custom-tooltip {
        animation: tooltipFadeIn 0.2s ease-out;
    }
    
    @keyframes tooltipFadeIn {
        from {
            opacity: 0;
            transform: translateY(4px);
        }
        to {
            opacity: 1;
            transform: translateY(0);
        }
    }
`;
document.head.appendChild(tooltipStyles);