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

// Load saved theme and initialize page
document.addEventListener('DOMContentLoaded', function() {
    const savedTheme = localStorage.getItem('theme');
    const themeToggle = document.querySelector('.theme-toggle i');
    
    if (savedTheme === 'light') {
        document.body.setAttribute('data-theme', 'light');
        themeToggle.className = 'fas fa-sun';
    }
    
    // Add staggered animation to resource cards
    const resourceCards = document.querySelectorAll('.resource-card');
    resourceCards.forEach((card, index) => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(30px)';
        
        setTimeout(() => {
            card.style.opacity = '1';
            card.style.transform = 'translateY(0)';
            card.style.transition = 'all 0.5s ease';
        }, index * 100);
    });
    
    // Initialize filter functionality
    initializeFilters();
});

// Filter resources based on branch, year, and type
function filterResources() {
    const branchFilter = document.getElementById('branchFilter').value;
    const yearFilter = document.getElementById('yearFilter').value;
    const typeFilter = document.getElementById('typeFilter').value;
    
    const resourceCards = document.querySelectorAll('.resource-card');
    let visibleCount = 0;
    
    resourceCards.forEach(card => {
        const cardBranch = card.getAttribute('data-branch');
        const cardYear = card.getAttribute('data-year');
        const cardType = card.getAttribute('data-type');
        
        const branchMatch = branchFilter === 'all' || cardBranch === branchFilter;
        const yearMatch = yearFilter === 'all' || cardYear === yearFilter;
        const typeMatch = typeFilter === 'all' || cardType === typeFilter;
        
        if (branchMatch && yearMatch && typeMatch) {
            card.style.display = 'flex';
            card.style.animation = 'fadeIn 0.3s ease-in-out';
            visibleCount++;
        } else {
            card.style.display = 'none';
        }
    });
    
    // Show/hide empty state
    toggleEmptyState(visibleCount === 0);
    
    // Update results count
    updateResultsCount(visibleCount);
}

// Initialize filter event listeners
function initializeFilters() {
    const filters = ['branchFilter', 'yearFilter', 'typeFilter'];
    
    filters.forEach(filterId => {
        const filter = document.getElementById(filterId);
        if (filter) {
            filter.addEventListener('change', filterResources);
        }
    });
}

// Toggle empty state display
function toggleEmptyState(show) {
    let emptyState = document.querySelector('.empty-state');
    
    if (show && !emptyState) {
        emptyState = document.createElement('div');
        emptyState.className = 'empty-state';
        emptyState.innerHTML = `
            <i class="fas fa-search"></i>
            <h3>No resources found</h3>
            <p>Try adjusting your filters to find more resources.</p>
        `;
        document.querySelector('.resources-grid').appendChild(emptyState);
    } else if (!show && emptyState) {
        emptyState.remove();
    }
}

// Update results count display
function updateResultsCount(count) {
    let countDisplay = document.querySelector('.results-count');
    
    if (!countDisplay) {
        countDisplay = document.createElement('div');
        countDisplay.className = 'results-count';
        countDisplay.style.cssText = `
            color: var(--text-secondary);
            font-size: 0.9rem;
            margin-bottom: 1rem;
            text-align: center;
        `;
        document.querySelector('.resources-grid').parentNode.insertBefore(
            countDisplay, 
            document.querySelector('.resources-grid')
        );
    }
    
    countDisplay.textContent = `Showing ${count} resource${count !== 1 ? 's' : ''}`;
}

// Download resource functionality
function downloadResource(button, resourceTitle, fileSize) {
    // Simulate download process
    const originalText = button.innerHTML;
    button.disabled = true;
    button.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Downloading...';
    
    // Simulate download delay
    setTimeout(() => {
        button.innerHTML = '<i class="fas fa-check"></i> Downloaded';
        button.style.backgroundColor = 'var(--success-color)';
        
        // Update download count
        const resourceCard = button.closest('.resource-card');
        const downloadStat = resourceCard.querySelector('.resource-stats span:has(i.fa-download)');
        if (downloadStat) {
            const currentCount = parseInt(downloadStat.textContent.match(/\d+/)[0]);
            downloadStat.innerHTML = `<i class="fas fa-download"></i> ${currentCount + 1} downloads`;
        }
        
        showNotification(`${resourceTitle} downloaded successfully!`, 'success');
        
        // Reset button after 2 seconds
        setTimeout(() => {
            button.disabled = false;
            button.innerHTML = originalText;
            button.style.backgroundColor = 'var(--accent-color)';
        }, 2000);
    }, 1500);
}

// Rate resource functionality
function rateResource(resourceCard, rating) {
    const ratingDisplay = resourceCard.querySelector('.resource-stats span:has(i.fa-star)');
    if (ratingDisplay) {
        ratingDisplay.innerHTML = `<i class="fas fa-star"></i> ${rating} rating`;
    }
    
    showNotification('Thank you for rating this resource!', 'success');
}

// Search resources functionality
function searchResources(searchTerm) {
    const resourceCards = document.querySelectorAll('.resource-card');
    const term = searchTerm.toLowerCase();
    let visibleCount = 0;
    
    resourceCards.forEach(card => {
        const title = card.querySelector('h3').textContent.toLowerCase();
        const description = card.querySelector('.resource-content p').textContent.toLowerCase();
        const meta = card.querySelector('.resource-meta').textContent.toLowerCase();
        
        if (title.includes(term) || description.includes(term) || meta.includes(term)) {
            card.style.display = 'flex';
            card.style.animation = 'fadeIn 0.3s ease-in-out';
            visibleCount++;
        } else {
            card.style.display = 'none';
        }
    });
    
    toggleEmptyState(visibleCount === 0);
    updateResultsCount(visibleCount);
}

// Upload resource functionality (placeholder)
function showUploadModal() {
    showNotification('Upload functionality will be available after backend integration', 'info');
}

// Sort resources functionality
function sortResources(sortBy) {
    const resourcesGrid = document.querySelector('.resources-grid');
    const resourceCards = Array.from(document.querySelectorAll('.resource-card'));
    
    resourceCards.sort((a, b) => {
        switch (sortBy) {
            case 'downloads':
                const downloadsA = parseInt(a.querySelector('.resource-stats span:has(i.fa-download)').textContent.match(/\d+/)[0]);
                const downloadsB = parseInt(b.querySelector('.resource-stats span:has(i.fa-download)').textContent.match(/\d+/)[0]);
                return downloadsB - downloadsA;
                
            case 'rating':
                const ratingA = parseFloat(a.querySelector('.resource-stats span:has(i.fa-star)').textContent.match(/\d+\.\d+/)[0]);
                const ratingB = parseFloat(b.querySelector('.resource-stats span:has(i.fa-star)').textContent.match(/\d+\.\d+/)[0]);
                return ratingB - ratingA;
                
            case 'name':
                const nameA = a.querySelector('h3').textContent.toLowerCase();
                const nameB = b.querySelector('h3').textContent.toLowerCase();
                return nameA.localeCompare(nameB);
                
            default:
                return 0;
        }
    });
    
    // Re-append sorted cards
    resourceCards.forEach(card => {
        resourcesGrid.appendChild(card);
    });
}

// Show notification utility
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 100px;
        right: 20px;
        background: var(--bg-secondary);
        color: var(--text-primary);
        padding: 1rem 1.5rem;
        border-radius: 0.5rem;
        box-shadow: var(--shadow-lg);
        border: 1px solid var(--border-color);
        z-index: 99999;
        transform: translateX(400px);
        transition: transform 0.3s ease;
    `;
    
    if (type === 'success') {
        notification.style.borderLeft = '4px solid var(--success-color)';
    } else if (type === 'error') {
        notification.style.borderLeft = '4px solid var(--error-color)';
    } else {
        notification.style.borderLeft = '4px solid var(--accent-color)';
    }
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.transform = 'translateX(0)';
    }, 100);
    
    setTimeout(() => {
        notification.style.transform = 'translateX(400px)';
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 300);
    }, 3000);
}

// Event listeners for resource interactions
document.addEventListener('click', function(e) {
    // Handle download buttons
    if (e.target.matches('.download-btn') || e.target.closest('.download-btn')) {
        e.preventDefault();
        const button = e.target.closest('.download-btn') || e.target;
        const resourceCard = button.closest('.resource-card');
        const resourceTitle = resourceCard.querySelector('h3').textContent;
        const fileSize = resourceCard.querySelector('.resource-stats span:has(.fa-file)').textContent;
        downloadResource(button, resourceTitle, fileSize);
    }
    
    // Handle upload button
    if (e.target.matches('.upload-btn') || e.target.closest('.upload-btn')) {
        showUploadModal();
    }
});

// Add search functionality if search input exists
document.addEventListener('DOMContentLoaded', function() {
    const searchInput = document.querySelector('#resourceSearch');
    if (searchInput) {
        searchInput.addEventListener('input', function() {
            searchResources(this.value);
        });
    }
});

// Modal Functions
function openResourceModal() {
    const modal = document.getElementById('resourceModal');
    modal.classList.add('show');
    document.body.style.overflow = 'hidden';
}

function closeResourceModal() {
    const modal = document.getElementById('resourceModal');
    modal.classList.remove('show');
    
    // Wait for animation to complete before resetting
    setTimeout(() => {
        document.body.style.overflow = 'auto';
        // Reset form
        document.getElementById('newResourceForm').reset();
    }, 300);
}

// Close modal when clicking outside
window.onclick = function(event) {
    const resourceModal = document.getElementById('resourceModal');
    if (event.target === resourceModal) {
        closeResourceModal();
    }
}

// Handle new resource form submission
document.getElementById('newResourceForm').addEventListener('submit', function(e) {
    e.preventDefault();
    
    const title = document.getElementById('resourceTitle').value;
    const branch = document.getElementById('resourceBranch').value;
    const year = document.getElementById('resourceYear').value;
    const type = document.getElementById('resourceType').value;
    const description = document.getElementById('resourceDescription').value;
    const file = document.getElementById('resourceFile').files[0];
    
    // Create new resource with dummy data
    const newResource = {
        id: Date.now(),
        title: title,
        branch: branch,
        year: year,
        type: type,
        description: description || "Resource uploaded by student",
        fileName: file ? file.name : "uploaded_file.pdf",
        fileSize: file ? (file.size / (1024 * 1024)).toFixed(1) + ' MB' : "1.2 MB",
        downloads: 0,
        rating: 0,
        author: "Anonymous Student",
        timestamp: "Just now"
    };
    
    // Add resource to the page
    addResourceToPage(newResource);
    
    // Close modal
    closeResourceModal();
    
    // Show success message
    showNotification('Resource uploaded successfully!', 'success');
});

// Function to add new resource to page
function addResourceToPage(resource) {
    const resourcesGrid = document.querySelector('.resources-grid');
    const typeIcons = {
        'Notes': 'fa-sticky-note',
        'Assignment': 'fa-tasks',
        'Project': 'fa-project-diagram',
        'Lab Manual': 'fa-flask',
        'Question Paper': 'fa-question-circle',
        'Solution': 'fa-check-circle',
        'Reference': 'fa-book-open'
    };
    
    const newResourceHTML = `
        <div class="resource-card fade-in-up">
            <div class="resource-header">
                <div class="resource-icon ${resource.type.toLowerCase().replace(' ', '-')}">
                    <i class="fas ${typeIcons[resource.type] || 'fa-file'}"></i>
                </div>
                <div class="resource-info">
                    <h3>${resource.title}</h3>
                    <span class="resource-meta">${resource.branch} • ${resource.year} • ${resource.type}</span>
                </div>
            </div>
            <div class="resource-content">
                <p>${resource.description}</p>
                <div class="resource-stats">
                    <span><i class="fas fa-download"></i> ${resource.downloads} downloads</span>
                    <span><i class="fas fa-star"></i> ${resource.rating} rating</span>
                    <span><i class="fas fa-file"></i> ${resource.fileSize}</span>
                </div>
            </div>
            <div class="resource-footer">
                <span class="uploaded-by">Uploaded by ${resource.author} • ${resource.timestamp}</span>
                <div class="resource-actions">
                    <button class="download-btn">
                        <i class="fas fa-download"></i>
                        Download
                    </button>
                </div>
            </div>
        </div>
    `;
    
    // Insert at the beginning of the resources grid
    resourcesGrid.insertAdjacentHTML('afterbegin', newResourceHTML);
    
    // Add animation to new resource
    const newResourceElement = resourcesGrid.firstElementChild;
    setTimeout(() => {
        newResourceElement.classList.add('fade-in-up');
    }, 100);
}

// Notification function (optimized version)
function showNotificationAlt(message, type = 'info') {
    // Remove existing notifications
    const existingNotification = document.querySelector('.notification');
    if (existingNotification) {
        existingNotification.remove();
    }
    
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <i class="fas ${type === 'success' ? 'fa-check-circle' : type === 'error' ? 'fa-exclamation-circle' : 'fa-info-circle'}"></i>
        <span>${message}</span>
    `;
    
    // Add styles with proper z-index to appear above navbar
    notification.style.cssText = `
        position: fixed;
        top: 100px;
        right: 20px;
        background: ${type === 'success' ? 'var(--success-color)' : type === 'error' ? 'var(--error-color)' : 'var(--accent-color)'};
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 0.8rem;
        box-shadow: var(--shadow-lg);
        z-index: 99999;
        display: flex;
        align-items: center;
        gap: 0.5rem;
        font-weight: 500;
        transform: translateX(400px);
        transition: transform 0.3s ease;
    `;
    
    document.body.appendChild(notification);
    
    // Slide in animation
    setTimeout(() => {
        notification.style.transform = 'translateX(0)';
    }, 100);
    
    // Auto remove after 3 seconds
    setTimeout(() => {
        notification.style.transform = 'translateX(400px)';
        setTimeout(() => {
            notification.remove();
        }, 300);
    }, 3000);
}