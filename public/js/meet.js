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
    
    // Add animations to meeting cards
    animateMeetingCards();
    
    // Update live meeting status
    updateLiveMeetingStatus();
    setInterval(updateLiveMeetingStatus, 30000); // Update every 30 seconds
    
    // Initialize meeting reminders
    initializeMeetingReminders();
});

// Animate meeting cards on load
function animateMeetingCards() {
    const meetingCards = document.querySelectorAll('.meeting-card');
    meetingCards.forEach((card, index) => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(30px)';
        
        setTimeout(() => {
            card.style.opacity = '1';
            card.style.transform = 'translateY(0)';
            card.style.transition = 'all 0.5s ease';
        }, index * 150);
    });
}

// Join meeting functionality
function joinMeeting(meetingId, meetingTitle) {
    // Simulate joining meeting
    showNotification('Connecting to meeting...', 'info');
    
    setTimeout(() => {
        // In real implementation, this would open the video meeting interface
        showMeetingModal(meetingId, meetingTitle);
    }, 1500);
}

// Show meeting modal (placeholder for actual meeting interface)
function showMeetingModal(meetingId, meetingTitle) {
    const modal = document.createElement('div');
    modal.className = 'meeting-modal';
    modal.innerHTML = `
        <div class="meeting-modal-content">
            <div class="meeting-modal-header">
                <h3><i class="fas fa-video"></i> ${meetingTitle}</h3>
                <button class="close-modal" onclick="closeMeetingModal()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="meeting-modal-body">
                <div class="video-placeholder">
                    <i class="fas fa-video" style="font-size: 4rem; color: var(--text-muted);"></i>
                    <p>Video meeting interface will be integrated here</p>
                    <p style="margin-top: 1rem; color: var(--text-secondary); font-size: 0.9rem;">
                        This is a placeholder. In the full implementation, this would show:
                    </p>
                    <ul style="text-align: left; color: var(--text-secondary); font-size: 0.85rem; margin-top: 0.5rem;">
                        <li>Video streams of participants</li>
                        <li>Chat functionality</li>
                        <li>Screen sharing controls</li>
                        <li>Meeting controls (mute, camera, etc.)</li>
                    </ul>
                </div>
                <div class="meeting-controls">
                    <button class="control-btn mute-btn">
                        <i class="fas fa-microphone"></i>
                    </button>
                    <button class="control-btn video-btn">
                        <i class="fas fa-video"></i>
                    </button>
                    <button class="control-btn screen-btn">
                        <i class="fas fa-desktop"></i>
                    </button>
                    <button class="control-btn leave-btn" onclick="leaveMeeting()">
                        <i class="fas fa-phone-slash"></i>
                    </button>
                </div>
            </div>
        </div>
    `;
    
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 1000;
        opacity: 0;
        transition: all 0.3s ease;
    `;
    
    const modalContent = modal.querySelector('.meeting-modal-content');
    modalContent.style.cssText = `
        background: var(--bg-secondary);
        border-radius: 1rem;
        padding: 2rem;
        max-width: 800px;
        width: 90%;
        max-height: 600px;
        border: 1px solid var(--border-color);
        transform: scale(0.7) translateY(-50px);
        opacity: 0;
        transition: all 0.3s ease;
    `;
    
    document.body.appendChild(modal);
    
    // Trigger animations
    setTimeout(() => {
        modal.style.opacity = '1';
        modal.style.background = 'rgba(0, 0, 0, 0.8)';
        modalContent.style.transform = 'scale(1) translateY(0)';
        modalContent.style.opacity = '1';
    }, 10);
}

// Close meeting modal
function closeMeetingModal() {
    const modal = document.querySelector('.meeting-modal');
    if (modal) {
        const modalContent = modal.querySelector('.meeting-modal-content');
        
        // Animate out
        modal.style.opacity = '0';
        modal.style.background = 'rgba(0, 0, 0, 0)';
        if (modalContent) {
            modalContent.style.transform = 'scale(0.7) translateY(-50px)';
            modalContent.style.opacity = '0';
        }
        
        // Remove after animation
        setTimeout(() => {
            modal.remove();
        }, 300);
    }
}

// Leave meeting
function leaveMeeting() {
    showNotification('Left the meeting', 'info');
    closeMeetingModal();
}

// Set meeting reminder
function setMeetingReminder(meetingId, meetingTitle, meetingTime) {
    // Store reminder in localStorage
    const reminders = JSON.parse(localStorage.getItem('meetingReminders') || '[]');
    const reminder = {
        id: meetingId,
        title: meetingTitle,
        time: meetingTime,
        timestamp: Date.now()
    };
    
    reminders.push(reminder);
    localStorage.setItem('meetingReminders', JSON.stringify(reminders));
    
    showNotification('Reminder set successfully!', 'success');
    
    // Update button state
    const button = event.target.closest('.reminder-btn');
    if (button) {
        button.innerHTML = '<i class="fas fa-check"></i> Reminder Set';
        button.style.backgroundColor = 'var(--success-color)';
        button.disabled = true;
    }
}

// Initialize meeting reminders check
function initializeMeetingReminders() {
    const reminders = JSON.parse(localStorage.getItem('meetingReminders') || '[]');
    
    reminders.forEach(reminder => {
        const reminderTime = new Date(reminder.time).getTime();
        const now = Date.now();
        const timeDiff = reminderTime - now;
        
        // If reminder is within 15 minutes, show notification
        if (timeDiff > 0 && timeDiff <= 900000) { // 15 minutes
            setTimeout(() => {
                showMeetingReminder(reminder);
            }, timeDiff - 300000); // 5 minutes before
        }
    });
}

// Show meeting reminder notification
function showMeetingReminder(reminder) {
    const notification = document.createElement('div');
    notification.className = 'meeting-reminder-notification';
    notification.innerHTML = `
        <div class="reminder-content">
            <h4><i class="fas fa-bell"></i> Meeting Reminder</h4>
            <p>${reminder.title}</p>
            <p>Starting in 5 minutes</p>
            <div class="reminder-actions">
                <button onclick="joinMeetingFromReminder('${reminder.id}', '${reminder.title}')" class="join-now-btn">
                    Join Now
                </button>
                <button onclick="dismissReminder(this)" class="dismiss-btn">
                    Dismiss
                </button>
            </div>
        </div>
    `;
    
    notification.style.cssText = `
        position: fixed;
        top: 100px;
        right: 20px;
        background: var(--bg-secondary);
        border: 2px solid var(--accent-color);
        border-radius: 1rem;
        padding: 1.5rem;
        box-shadow: var(--shadow-lg);
        z-index: 1001;
        transform: translateX(400px);
        transition: transform 0.3s ease;
        min-width: 300px;
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.transform = 'translateX(0)';
    }, 100);
}

// Join meeting from reminder
function joinMeetingFromReminder(meetingId, meetingTitle) {
    dismissReminder(event.target.closest('.meeting-reminder-notification'));
    joinMeeting(meetingId, meetingTitle);
}

// Dismiss reminder
function dismissReminder(element) {
    const notification = element.closest ? element.closest('.meeting-reminder-notification') : element;
    if (notification) {
        notification.style.transform = 'translateX(400px)';
        setTimeout(() => {
            notification.remove();
        }, 300);
    }
}

// Update live meeting status
function updateLiveMeetingStatus() {
    const liveMeetings = document.querySelectorAll('.meeting-card.active');
    
    liveMeetings.forEach(meeting => {
        const participantCount = meeting.querySelector('.detail-item:has(.fa-users) span');
        if (participantCount) {
            // Simulate changing participant count
            const currentCount = parseInt(participantCount.textContent.match(/\d+/)[0]);
            const variation = Math.floor(Math.random() * 3) - 1; // -1, 0, or 1
            const newCount = Math.max(1, currentCount + variation);
            participantCount.textContent = `${newCount} participants`;
        }
    });
}

// View meeting recording
function viewRecording(meetingId, meetingTitle) {
    showNotification('Opening meeting recording...', 'info');
    
    // Placeholder for actual recording player
    setTimeout(() => {
        showNotification('Recording functionality will be available after backend integration', 'info');
    }, 1000);
}

// View meeting summary
function viewSummary(meetingId, meetingTitle) {
    const summaryModal = document.createElement('div');
    summaryModal.className = 'summary-modal';
    summaryModal.innerHTML = `
        <div class="summary-modal-content">
            <div class="summary-header">
                <h3><i class="fas fa-file-alt"></i> Meeting Summary: ${meetingTitle}</h3>
                <button class="close-summary" onclick="closeSummaryModal()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="summary-body">
                <div class="summary-section">
                    <h4>Meeting Details</h4>
                    <ul>
                        <li><strong>Duration:</strong> 50 minutes</li>
                        <li><strong>Participants:</strong> 8 attendees</li>
                        <li><strong>Date:</strong> Sep 28, 2025</li>
                    </ul>
                </div>
                <div class="summary-section">
                    <h4>Key Discussion Points</h4>
                    <ul>
                        <li>Current equipment status and issues identified</li>
                        <li>Budget allocation for new computer systems</li>
                        <li>Timeline for procurement and installation</li>
                        <li>Temporary solutions for affected students</li>
                    </ul>
                </div>
                <div class="summary-section">
                    <h4>Action Items</h4>
                    <ul>
                        <li>✅ Approve budget for 20 new computers</li>
                        <li>✅ Contact vendors for quotations</li>
                        <li>🔄 Schedule installation by October 15</li>
                        <li>🔄 Arrange temporary lab access for students</li>
                    </ul>
                </div>
                <div class="summary-section">
                    <h4>Next Steps</h4>
                    <p>Equipment will be procured and installed by October 15, 2025. Students will be notified once the lab is fully operational.</p>
                </div>
            </div>
        </div>
    `;
    
    summaryModal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.8);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 1000;
    `;
    
    document.body.appendChild(summaryModal);
}

// Close summary modal
function closeSummaryModal() {
    const modal = document.querySelector('.summary-modal');
    if (modal) {
        modal.remove();
    }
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
        z-index: 1000;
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

// Event listeners for meeting interactions
document.addEventListener('click', function(e) {
    // Handle join meeting buttons
    if (e.target.matches('.join-btn') || e.target.closest('.join-btn')) {
        const button = e.target.closest('.join-btn') || e.target;
        const meetingCard = button.closest('.meeting-card');
        const meetingTitle = meetingCard.querySelector('h3').textContent;
        const meetingId = `meeting_${Date.now()}`;
        joinMeeting(meetingId, meetingTitle);
    }
    
    // Handle reminder buttons
    if (e.target.matches('.reminder-btn') || e.target.closest('.reminder-btn')) {
        const button = e.target.closest('.reminder-btn') || e.target;
        const meetingCard = button.closest('.meeting-card');
        const meetingTitle = meetingCard.querySelector('h3').textContent;
        const meetingTime = meetingCard.querySelector('.detail-item:has(.fa-calendar) span').textContent;
        const meetingId = `meeting_${Date.now()}`;
        setMeetingReminder(meetingId, meetingTitle, meetingTime);
    }
    
    // Handle recording buttons
    if (e.target.matches('.recording-btn') || e.target.closest('.recording-btn')) {
        const button = e.target.closest('.recording-btn') || e.target;
        const meetingCard = button.closest('.meeting-card');
        const meetingTitle = meetingCard.querySelector('h3').textContent;
        const meetingId = `meeting_${Date.now()}`;
        viewRecording(meetingId, meetingTitle);
    }
    
    // Handle summary buttons
    if (e.target.matches('.summary-btn') || e.target.closest('.summary-btn')) {
        const button = e.target.closest('.summary-btn') || e.target;
        const meetingCard = button.closest('.meeting-card');
        const meetingTitle = meetingCard.querySelector('h3').textContent;
        const meetingId = `meeting_${Date.now()}`;
        viewSummary(meetingId, meetingTitle);
    }
});

// Schedule Meeting Form Handler
document.getElementById('scheduleMeetingForm').addEventListener('submit', function(e) {
    e.preventDefault();
    
    const relatedIssue = document.getElementById('relatedIssue').value;
    const title = document.getElementById('meetingTitle').value;
    const date = document.getElementById('meetingDate').value;
    const time = document.getElementById('meetingTime').value;
    const description = document.getElementById('meetingDescription').value;
    
    // Format date and time
    const meetingDateTime = new Date(`${date}T${time}`);
    const formattedDate = meetingDateTime.toLocaleDateString('en-US', {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
    const formattedTime = meetingDateTime.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit'
    });
    
    // Generate meeting ID and link
    const meetingId = `MTG${Date.now().toString().slice(-6)}`;
    const meetingLink = `https://meet.pulse-student.com/room/${meetingId}`;
    
    // Create new meeting object
    const newMeeting = {
        id: meetingId,
        title: title,
        description: description,
        date: formattedDate,
        time: formattedTime,
        relatedIssue: relatedIssue,
        link: meetingLink,
        host: "Anonymous Student",
        timestamp: "Just now",
        participants: 0,
        status: "scheduled"
    };
    
    // Add meeting to the page
    addMeetingToPage(newMeeting);
    
    // Reset form
    document.getElementById('scheduleMeetingForm').reset();
    
    // Show success message with meeting details
    showMeetingCreatedNotification(newMeeting);
});

// Function to add new meeting to the meetings grid
function addMeetingToPage(meeting) {
    const meetingsGrid = document.getElementById('meetingsGrid');
    
    const newMeetingHTML = `
        <div class="meeting-card upcoming fadeInUp">
            <div class="meeting-header">
                <h3>${meeting.title}</h3>
                <span class="meeting-status scheduled">SCHEDULED</span>
            </div>
            <div class="meeting-details">
                <div class="detail-item">
                    <i class="fas fa-calendar"></i>
                    <span>${meeting.date}, ${meeting.time}</span>
                </div>
                <div class="detail-item">
                    <i class="fas fa-users"></i>
                    <span>Expected: ${meeting.participants} participants</span>
                </div>
                <div class="detail-item">
                    <i class="fas fa-user-tie"></i>
                    <span>Host: ${meeting.host}</span>
                </div>
                ${meeting.relatedIssue ? `
                <div class="detail-item">
                    <i class="fas fa-tag"></i>
                    <span>Issue ID: #${meeting.relatedIssue}</span>
                </div>
                ` : ''}
                <div class="detail-item">
                    <i class="fas fa-link"></i>
                    <span>Meeting ID: ${meeting.id}</span>
                </div>
            </div>
            <div class="meeting-description">
                <p>${meeting.description}</p>
            </div>
            <div class="meeting-actions">
                <button class="join-btn" onclick="copyMeetingLink('${meeting.link}')">
                    <i class="fas fa-copy"></i>
                    Copy Link
                </button>
                <button class="info-btn">
                    <i class="fas fa-bell"></i>
                    Set Reminder
                </button>
            </div>
        </div>
    `;
    
    // Insert at the beginning of the meetings grid
    meetingsGrid.insertAdjacentHTML('afterbegin', newMeetingHTML);
    
    // Scroll to the new meeting
    const newMeetingElement = meetingsGrid.firstElementChild;
    newMeetingElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

// Function to copy meeting link to clipboard
function copyMeetingLink(link) {
    navigator.clipboard.writeText(link).then(() => {
        showNotification('Meeting link copied to clipboard!', 'success');
    }).catch(() => {
        // Fallback for older browsers
        const textArea = document.createElement('textarea');
        textArea.value = link;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        showNotification('Meeting link copied to clipboard!', 'success');
    });
}

// Function to show meeting created notification
function showMeetingCreatedNotification(meeting) {
    const notification = document.createElement('div');
    notification.className = 'notification success meeting-notification';
    notification.innerHTML = `
        <div class="notification-content">
            <div class="notification-header">
                <i class="fas fa-check-circle"></i>
                <span>Meeting Scheduled Successfully!</span>
            </div>
            <div class="notification-body">
                <p><strong>${meeting.title}</strong></p>
                <p>${meeting.date} at ${meeting.time}</p>
                <p>Meeting ID: <strong>${meeting.id}</strong></p>
                <button onclick="copyMeetingLink('${meeting.link}')" class="copy-link-btn">
                    <i class="fas fa-copy"></i> Copy Link
                </button>
            </div>
        </div>
    `;
    
    // Add styles
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: var(--success-color);
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 0.5rem;
        box-shadow: var(--shadow-lg);
        z-index: 1002;
        max-width: 350px;
        animation: slideInRight 0.3s ease;
    `;
    
    document.body.appendChild(notification);
    
    // Auto remove after 10 seconds
    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => {
            notification.remove();
        }, 300);
    }, 10000);
}

// General notification function (reuse from other pages)
function showNotification(message, type = 'info') {
    // Remove existing notifications
    const existingNotification = document.querySelector('.notification:not(.meeting-notification)');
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
    
    // Add styles
    notification.style.cssText = `
        position: fixed;
        top: 80px;
        right: 20px;
        background: ${type === 'success' ? 'var(--success-color)' : type === 'error' ? 'var(--error-color)' : 'var(--accent-color)'};
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 0.5rem;
        box-shadow: var(--shadow-lg);
        z-index: 1002;
        display: flex;
        align-items: center;
        gap: 0.5rem;
        font-weight: 500;
        animation: slideInRight 0.3s ease;
    `;
    
    document.body.appendChild(notification);
    
    // Auto remove after 3 seconds
    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => {
            notification.remove();
        }, 300);
    }, 3000);
}