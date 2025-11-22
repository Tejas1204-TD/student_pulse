// Theme Toggle Functionality (shared across all pages)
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
    const savedTheme = localStorage.getItem('theme');
    const themeToggle = document.querySelector('.theme-toggle i');
    
    if (savedTheme === 'light') {
        document.body.setAttribute('data-theme', 'light');
        themeToggle.className = 'fas fa-sun';
    }
    
    // Add staggered animation to event cards
    const eventCards = document.querySelectorAll('.event-card');
    eventCards.forEach((card, index) => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(30px)';
        
        setTimeout(() => {
            card.style.opacity = '1';
            card.style.transform = 'translateY(0)';
            card.style.transition = 'all 0.5s ease';
        }, index * 150);
    });
    
    // Add real-time countdown for deadline events
    updateDeadlineCountdowns();
    setInterval(updateDeadlineCountdowns, 60000); // Update every minute
    
    // Initialize event form handlers
    initializeEventForms();
});

// Simple form variables - no multi-step needed

// Initialize event forms and handlers
function initializeEventForms() {
    const newEventForm = document.getElementById('newEventForm');
    if (newEventForm) {
        newEventForm.addEventListener('submit', handleCreateEvent);
    }
    
    // Auto-set today's date as minimum for date inputs
    const today = new Date().toISOString().split('T')[0];
    const startDateInput = document.getElementById('startDate');
    const endDateInput = document.getElementById('endDate');
    
    if (startDateInput) {
        startDateInput.min = today;
        startDateInput.addEventListener('change', function() {
            if (endDateInput) {
                endDateInput.min = this.value;
            }
        });
    }
    
    if (endDateInput) {
        endDateInput.min = today;
    }
    
    // Initialize file input handler
    const imageInput = document.getElementById('eventImage');
    const fileInfo = document.querySelector('.file-info');
    
    if (imageInput && fileInfo) {
        // Make file info clickable
        fileInfo.addEventListener('click', () => {
            imageInput.click();
        });
        
        // Handle file selection
        imageInput.addEventListener('change', function(e) {
            const file = e.target.files[0];
            const fileInfoText = fileInfo.querySelector('span');
            
            if (file) {
                fileInfo.parentElement.classList.add('file-selected');
                fileInfoText.textContent = `Selected: ${file.name}`;
            } else {
                fileInfo.parentElement.classList.remove('file-selected');
                fileInfoText.textContent = 'Choose an image for your event (max 5MB)';
            }
        });
    }
    
    // Character counters not needed for simplified form
}

// Filter events by type
function filterEvents(type) {
    const eventCards = document.querySelectorAll('.event-card');
    
    eventCards.forEach(card => {
        if (type === 'all' || card.classList.contains(type)) {
            card.style.display = 'flex';
            card.style.animation = 'fadeIn 0.3s ease-in-out';
        } else {
            card.style.display = 'none';
        }
    });
}

// Search events functionality
function searchEvents(searchTerm) {
    const eventCards = document.querySelectorAll('.event-card');
    const term = searchTerm.toLowerCase();
    
    eventCards.forEach(card => {
        const title = card.querySelector('h3').textContent.toLowerCase();
        const description = card.querySelector('.event-description').textContent.toLowerCase();
        
        if (title.includes(term) || description.includes(term)) {
            card.style.display = 'flex';
            card.style.animation = 'fadeIn 0.3s ease-in-out';
        } else {
            card.style.display = 'none';
        }
    });
}

// Update countdown timers for deadline events
function updateDeadlineCountdowns() {
    const deadlineCards = document.querySelectorAll('.event-card.deadline');
    
    deadlineCards.forEach(card => {
        const dateElement = card.querySelector('.detail-item:has(i.fa-calendar) span');
        if (dateElement) {
            const eventDate = new Date(dateElement.textContent + ', 2025');
            const now = new Date();
            const timeDiff = eventDate - now;
            
            if (timeDiff > 0) {
                const days = Math.floor(timeDiff / (1000 * 60 * 60 * 24));
                const hours = Math.floor((timeDiff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
                
                let countdownText = '';
                if (days > 0) {
                    countdownText = `${days} day${days !== 1 ? 's' : ''} left`;
                } else if (hours > 0) {
                    countdownText = `${hours} hour${hours !== 1 ? 's' : ''} left`;
                } else {
                    countdownText = 'Due soon!';
                }
                
                // Add or update countdown display
                let countdownEl = card.querySelector('.countdown-display');
                if (!countdownEl) {
                    countdownEl = document.createElement('div');
                    countdownEl.className = 'countdown-display';
                    countdownEl.style.cssText = `
                        background: rgba(239, 68, 68, 0.1);
                        color: var(--error-color);
                        padding: 0.5rem;
                        border-radius: 0.5rem;
                        text-align: center;
                        font-weight: 500;
                        margin-top: 1rem;
                        border: 1px solid var(--error-color);
                    `;
                    card.querySelector('.event-content').appendChild(countdownEl);
                }
                countdownEl.textContent = countdownText;
            }
        }
    });
}

// RSVP functionality for events
function toggleRSVP(button, eventId) {
    const isRSVPed = button.classList.contains('rsvped');
    
    if (isRSVPed) {
        button.classList.remove('rsvped');
        button.innerHTML = '<i class="fas fa-calendar-plus"></i> RSVP';
        button.style.backgroundColor = 'var(--accent-color)';
        showNotification('RSVP cancelled', 'info');
    } else {
        button.classList.add('rsvped');
        button.innerHTML = '<i class="fas fa-check"></i> RSVP\'d';
        button.style.backgroundColor = 'var(--success-color)';
        showNotification('RSVP confirmed! You\'ll receive a reminder.', 'success');
    }
}

// Share event functionality
function shareEvent(eventTitle, eventDate) {
    if (navigator.share) {
        navigator.share({
            title: eventTitle,
            text: `Check out this event: ${eventTitle} on ${eventDate}`,
            url: window.location.href
        });
    } else {
        // Fallback: copy to clipboard
        const shareText = `${eventTitle} - ${eventDate} | ${window.location.href}`;
        navigator.clipboard.writeText(shareText).then(() => {
            showNotification('Event link copied to clipboard!', 'success');
        });
    }
}

// Simplified form helper functions (no multi-step needed)

// Old showNotification function removed - using new one at end of file

// Add event card hover effects
document.addEventListener('DOMContentLoaded', function() {
    const eventCards = document.querySelectorAll('.event-card');
    
    eventCards.forEach(card => {
        card.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-8px)';
        });
        
        card.addEventListener('mouseleave', function() {
            this.style.transform = 'translateY(-4px)';
        });
    });
});

// Add click handlers for event interactions
document.addEventListener('click', function(e) {
    // Handle RSVP buttons
    if (e.target.matches('.rsvp-btn') || e.target.closest('.rsvp-btn')) {
        const button = e.target.closest('.rsvp-btn') || e.target;
        const eventCard = button.closest('.event-card');
        const eventTitle = eventCard.querySelector('h3').textContent;
        toggleRSVP(button, eventTitle);
    }
    
    // Handle share buttons
    if (e.target.matches('.share-btn') || e.target.closest('.share-btn')) {
        const button = e.target.closest('.share-btn') || e.target;
        const eventCard = button.closest('.event-card');
        const eventTitle = eventCard.querySelector('h3').textContent;
        const eventDate = eventCard.querySelector('.detail-item:has(i.fa-calendar) span').textContent;
        shareEvent(eventTitle, eventDate);
    }
});

// Old functions removed - using new simplified functions at end of file

// Old event creation code removed - using new enhanced system

// Old functions removed - using new simplified functions at end of file

// Enhanced Event Management Functions
function showCreateEventModal() {
    console.log('showCreateEventModal() called');
    const modal = document.getElementById('eventModal');
    
    if (modal) {
        modal.style.display = 'flex';
        modal.classList.add('show');
        
        // Set default date to today
        const today = new Date().toISOString().split('T')[0];
        const startDateField = document.getElementById('startDate');
        if (startDateField) {
            startDateField.value = today;
            startDateField.min = today; // Prevent past dates
        }
        
        // Clear form
        document.getElementById('newEventForm').reset();
        // Reset date after clearing form
        if (startDateField) {
            startDateField.value = today;
        }
        
        console.log('Event modal opened successfully');
    } else {
        console.error('Modal with id "eventModal" not found!');
    }
}

// Make function globally accessible
window.showCreateEventModal = showCreateEventModal;

function closeEventModal() {
    const modal = document.getElementById('eventModal');
    if (modal) {
        modal.classList.remove('show');
        setTimeout(() => {
            modal.style.display = 'none';
        }, 300);
    }
}

function showAdminInfoModal() {
    document.getElementById('adminInfoModal').style.display = 'flex';
}

function closeAdminInfoModal() {
    const modal = document.getElementById('adminInfoModal');
    if (modal) {
        modal.style.display = 'none';
    }
}

function closeAdminInfoModal() {
    document.getElementById('adminInfoModal').style.display = 'none';
}

// Image upload functionality
function removeEventImage(event) {
    event.stopPropagation();
    document.getElementById('eventImage').value = '';
    document.getElementById('imagePreview').style.display = 'none';
    document.getElementById('uploadPlaceholder').style.display = 'block';
}

// Character counters
function updateCharacterCount() {
    const titleInput = document.getElementById('eventTitle');
    const descInput = document.getElementById('eventDescription');
    const titleCounter = document.getElementById('titleCounter');
    const descCounter = document.getElementById('descCounter');
    
    if (titleInput && titleCounter) {
        titleCounter.textContent = titleInput.value.length;
    }
    if (descInput && descCounter) {
        descCounter.textContent = descInput.value.length;
    }
}

// Quick time setters
function setQuickTime(startTime, endTime) {
    document.getElementById('startTime').value = startTime;
    document.getElementById('endTime').value = endTime;
}

// Location suggestions
function setLocation(location) {
    document.getElementById('eventLocation').value = location;
}

// Audience suggestions  
function setAudience(audience) {
    document.getElementById('targetAudience').value = audience;
}

// Make functions globally accessible
window.showAdminInfoModal = showAdminInfoModal;
window.closeAdminInfoModal = closeAdminInfoModal;
window.removeEventImage = removeEventImage;
window.setQuickTime = setQuickTime;
window.setLocation = setLocation;
window.setAudience = setAudience;

function resetEventForm() {
    document.getElementById('newEventForm').reset();
    // Reset date to today
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('startDate').value = today;
}

// Handle create event form submission
async function handleCreateEvent(e) {
    e.preventDefault();
    
    // Find the submit button in the form
    const createBtn = e.target.querySelector('button[type="submit"]');
    if (!createBtn) {
        console.error('Submit button not found in form');
        return;
    }
    
    const originalText = createBtn.innerHTML;
    
    // Show loading state
    createBtn.disabled = true;
    createBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating Event...';
    
    try {
        const formData = new FormData(e.target);
        
        // Get form values for validation
        const title = formData.get('title');
        const description = formData.get('description');
        const start_date = formData.get('start_date');
        const type = formData.get('type');
        const end_date = formData.get('end_date');
        const start_time = formData.get('start_time');
        const end_time = formData.get('end_time');
        
        // Validate required fields
        if (!title || !description || !start_date || !type) {
            throw new Error('Please fill in all required fields (Title, Description, Start Date, Type)');
        }
        
        // Validate date logic only
        if (end_date && end_date.trim() !== '' && start_date && end_date < start_date) {
            throw new Error('End date cannot be before start date');
        }
        
        // Skip time validation for simplified form - let backend handle it if needed
        
        console.log('Submitting event with data:', Object.fromEntries(formData.entries()));
        
        const response = await fetch('/events/create', {
            method: 'POST',
            credentials: 'include', // Include cookies for authentication
            body: formData  // Send as FormData to support file uploads
        });
        
        console.log('Response status:', response.status);
        console.log('Response headers:', response.headers);
        
        const result = await response.json();
        console.log('Response result:', result);
        
        if (result.success) {
            showNotification('🎉 Event created successfully!', 'success');
            closeEventModal();
            
            // Refresh the page to show the new event
            setTimeout(() => {
                window.location.reload();
            }, 1500);
        } else {
            // Handle specific error cases
            if (response.status === 401) {
                throw new Error('🔐 Please login as admin to create events');
            } else if (response.status === 403) {
                throw new Error('🚫 Only administrators can create events');
            } else {
                throw new Error(result.message || 'Failed to create event');
            }
        }
        
    } catch (error) {
        console.error('Error creating event:', error);
        showNotification(error.message || 'Failed to create event. Please try again.', 'error');
    } finally {
        // Reset button state
        if (createBtn) {
            createBtn.disabled = false;
            createBtn.innerHTML = originalText;
        }
    }
}

// Edit existing event
async function editEvent(eventId) {
    try {
        // Fetch event details
        const response = await fetch(`/events/${eventId}`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        if (!response.ok) {
            throw new Error('Failed to fetch event details');
        }
        
        const event = await response.json();
        
        // Populate form with existing data
        document.getElementById('eventTitle').value = event.title || '';
        document.getElementById('eventDescription').value = event.description || '';
        document.getElementById('eventType').value = event.type || '';
        document.getElementById('eventPriority').value = event.priority || 'medium';
        document.getElementById('startDate').value = event.start_date ? event.start_date.split('T')[0] : '';
        document.getElementById('endDate').value = event.end_date ? event.end_date.split('T')[0] : '';
        document.getElementById('startTime').value = event.start_time || '';
        document.getElementById('endTime').value = event.end_time || '';
        document.getElementById('eventLocation').value = event.location || '';
        document.getElementById('targetAudience').value = event.target_audience || '';
        document.getElementById('eventStatus').value = event.status || 'upcoming';
        document.getElementById('eventNotes').value = event.notes || '';
        
        // Update modal title and button
        document.querySelector('#eventModal .modal-header h2').innerHTML = '<i class="fas fa-edit"></i> Edit Event';
        document.getElementById('createEventBtn').innerHTML = '<i class="fas fa-save"></i> Update Event';
        
        // Store event ID for update
        document.getElementById('newEventForm').dataset.eventId = eventId;
        
        showCreateEventModal();
        
    } catch (error) {
        console.error('Error loading event for edit:', error);
        showNotification('Failed to load event details', 'error');
    }
}

// Delete event
async function deleteEvent(eventId) {
    if (!confirm('Are you sure you want to delete this event? This action cannot be undone.')) {
        return;
    }
    
    try {
        const response = await fetch(`/events/${eventId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        const result = await response.json();
        
        if (result.success) {
            showNotification('Event deleted successfully!', 'success');
            
            // Remove event card with animation
            const eventCard = document.querySelector(`[data-event-id="${eventId}"]`);
            if (eventCard) {
                eventCard.style.animation = 'slideOutUp 0.3s ease';
                setTimeout(() => {
                    eventCard.remove();
                    
                    // Check if no events remain
                    const remainingEvents = document.querySelectorAll('.event-card');
                    if (remainingEvents.length === 0) {
                        // Reload page to show "no events" state
                        window.location.reload();
                    }
                }, 300);
            }
        } else {
            throw new Error(result.message || 'Failed to delete event');
        }
        
    } catch (error) {
        console.error('Error deleting event:', error);
        showNotification('Failed to delete event. Please try again.', 'error');
    }
}

// Notification function
function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <i class="fas ${type === 'success' ? 'fa-check-circle' : type === 'error' ? 'fa-exclamation-circle' : 'fa-info-circle'}"></i>
        <span>${message}</span>
    `;
    
    // Add to page
    document.body.appendChild(notification);
    
    // Show notification
    setTimeout(() => notification.classList.add('show'), 100);
    
    // Hide after 3 seconds
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Close event modal
function closeEventModal() {
    const modal = document.getElementById('eventModal');
    modal.classList.remove('show');
    
    // Wait for animation to complete before hiding completely
    setTimeout(() => {
        modal.style.display = 'none';
        document.getElementById('newEventForm').reset();
        
        // Clear any edit state
        document.querySelector('#eventModal .modal-header h2').innerHTML = '<i class="fas fa-plus-circle"></i> Create New Event';
        document.getElementById('createEventBtn').innerHTML = '<i class="fas fa-plus"></i> Create Event';
        document.getElementById('newEventForm').removeAttribute('data-event-id');
    }, 300);
}

// Make function globally accessible
window.closeEventModal = closeEventModal;

// New sidebar functionality
function shareEvents() {
    if (navigator.share) {
        navigator.share({
            title: 'Campus Events - Pulse Student',
            text: 'Check out the latest campus events and activities!',
            url: window.location.href
        }).then(() => {
            showNotification('📤 Events page shared successfully!', 'success');
        }).catch(() => {
            copyToClipboard();
        });
    } else {
        copyToClipboard();
    }
}

function copyToClipboard() {
    navigator.clipboard.writeText(window.location.href).then(() => {
        showNotification('📋 Link copied to clipboard!', 'success');
    }).catch(() => {
        showNotification('❌ Failed to copy link', 'error');
    });
}

function exportEvents() {
    const events = document.querySelectorAll('.event-card');
    if (events.length === 0) {
        showNotification('⚠️ No events to export', 'warning');
        return;
    }
    
    let icsContent = 'BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:-//Pulse Student//Events//EN\n';
    
    events.forEach(card => {
        const title = card.querySelector('.event-header h3')?.textContent || 'Event';
        const description = card.querySelector('.event-description')?.textContent || '';
        const date = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
        
        icsContent += `BEGIN:VEVENT\n`;
        icsContent += `SUMMARY:${title}\n`;
        icsContent += `DESCRIPTION:${description}\n`;
        icsContent += `DTSTART:${date}\n`;
        icsContent += `END:VEVENT\n`;
    });
    
    icsContent += 'END:VCALENDAR';
    
    const blob = new Blob([icsContent], { type: 'text/calendar' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'campus-events.ics';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showNotification('📅 Calendar file downloaded!', 'success');
}

// Make new functions globally accessible
window.shareEvents = shareEvents;
window.exportEvents = exportEvents;