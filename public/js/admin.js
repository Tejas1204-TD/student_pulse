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
    
    // Initialize admin dashboard
    initializeAdminDashboard();
});

// Initialize Admin Dashboard
function initializeAdminDashboard() {
    // Initialize student search
    const studentSearch = document.getElementById('studentSearch');
    if (studentSearch) {
        studentSearch.addEventListener('input', function() {
            searchStudents(this.value);
        });
    }
    
    // Initialize filter buttons
    const filterButtons = document.querySelectorAll('.filter-btn');
    filterButtons.forEach(button => {
        button.addEventListener('click', function() {
            // Update active state
            filterButtons.forEach(btn => btn.classList.remove('active'));
            this.classList.add('active');
        });
    });
    
    // Set first filter button as active
    if (filterButtons.length > 0) {
        filterButtons[0].classList.add('active');
    }
    
    // Add event listeners for action buttons
    initializeActionButtons();
    
    // Update dashboard stats dynamically
    updateDashboardStats();
    
    // Add animations to cards
    addCardAnimations();
}

// Student Management Functions
function searchStudents(searchTerm) {
    const tableRows = document.querySelectorAll('#studentsTableBody tr');
    const term = searchTerm.toLowerCase();
    
    tableRows.forEach(row => {
        const studentName = row.querySelector('.student-info span').textContent.toLowerCase();
        const studentEmail = row.cells[1].textContent.toLowerCase();
        const studentBranch = row.cells[2].textContent.toLowerCase();
        
        if (studentName.includes(term) || studentEmail.includes(term) || studentBranch.includes(term)) {
            row.style.display = '';
        } else {
            row.style.display = 'none';
        }
    });
}

function filterStudents(status) {
    const tableRows = document.querySelectorAll('#studentsTableBody tr');
    
    tableRows.forEach(row => {
        const statusBadge = row.querySelector('.status-badge');
        const studentStatus = statusBadge.classList.contains('active') ? 'active' : 'inactive';
        
        if (status === 'all' || studentStatus === status) {
            row.style.display = '';
        } else {
            row.style.display = 'none';
        }
    });
}

// Action Button Functions
function initializeActionButtons() {
    // Student action buttons
    document.addEventListener('click', function(e) {
        const actionBtn = e.target.closest('.action-btn');
        if (!actionBtn) return;
        
        const studentRow = actionBtn.closest('tr');
        const studentName = studentRow ? studentRow.querySelector('.student-info span').textContent : '';
        
        if (actionBtn.classList.contains('view')) {
            viewStudentProfile(studentName, studentRow);
        } else if (actionBtn.classList.contains('edit')) {
            editStudent(studentName, studentRow);
        } else if (actionBtn.classList.contains('ban')) {
            suspendStudent(studentName, studentRow);
        } else if (actionBtn.classList.contains('resolve')) {
            resolvePost(actionBtn);
        } else if (actionBtn.classList.contains('schedule')) {
            schedulePostMeeting(actionBtn);
        }
    });
}

function viewStudentProfile(studentName, row) {
    const email = row.cells[1].textContent;
    const branch = row.cells[2].textContent;
    const year = row.cells[3].textContent;
    const postsMade = row.querySelector('.posts-made').textContent;
    const postsSolved = row.querySelector('.posts-solved').textContent;
    
    showModal('Student Profile', `
        <div class="student-profile-modal">
            <div class="profile-header">
                <div class="profile-avatar-large">
                    <i class="fas fa-user"></i>
                </div>
                <h3>${studentName}</h3>
            </div>
            <div class="profile-details">
                <div class="detail-item">
                    <strong>Email:</strong> ${email}
                </div>
                <div class="detail-item">
                    <strong>Branch:</strong> ${branch}
                </div>
                <div class="detail-item">
                    <strong>Year:</strong> ${year}
                </div>
                <div class="detail-item">
                    <strong>Posts Made:</strong> ${postsMade}
                </div>
                <div class="detail-item">
                    <strong>Posts Solved:</strong> ${postsSolved}
                </div>
            </div>
        </div>
    `);
}

function editStudent(studentName, row) {
    const email = row.cells[1].textContent;
    const branch = row.cells[2].textContent;
    const year = row.cells[3].textContent;
    
    showModal('Edit Student', `
        <form class="edit-student-form">
            <div class="form-group">
                <label>Name:</label>
                <input type="text" value="${studentName}" readonly>
            </div>
            <div class="form-group">
                <label>Email:</label>
                <input type="email" value="${email}" readonly>
            </div>
            <div class="form-group">
                <label>Branch:</label>
                <select>
                    <option value="CSE" ${branch === 'CSE' ? 'selected' : ''}>CSE</option>
                    <option value="ECE" ${branch === 'ECE' ? 'selected' : ''}>ECE</option>
                    <option value="EEE" ${branch === 'EEE' ? 'selected' : ''}>EEE</option>
                    <option value="IT" ${branch === 'IT' ? 'selected' : ''}>IT</option>
                    <option value="ME" ${branch === 'ME' ? 'selected' : ''}>ME</option>
                </select>
            </div>
            <div class="form-group">
                <label>Year:</label>
                <select>
                    <option value="1st Year" ${year === '1st Year' ? 'selected' : ''}>1st Year</option>
                    <option value="2nd Year" ${year === '2nd Year' ? 'selected' : ''}>2nd Year</option>
                    <option value="3rd Year" ${year === '3rd Year' ? 'selected' : ''}>3rd Year</option>
                    <option value="4th Year" ${year === '4th Year' ? 'selected' : ''}>4th Year</option>
                </select>
            </div>
            <div class="modal-actions">
                <button type="button" onclick="closeModal()" class="btn-secondary">Cancel</button>
                <button type="submit" class="btn-primary">Save Changes</button>
            </div>
        </form>
    `);
}

function suspendStudent(studentName, row) {
    showConfirmModal(
        'Suspend Student',
        `Are you sure you want to suspend ${studentName}? This action will prevent them from posting or commenting.`,
        function() {
            // Update status badge
            const statusBadge = row.querySelector('.status-badge');
            statusBadge.textContent = 'Suspended';
            statusBadge.className = 'status-badge inactive';
            
            showNotification(`${studentName} has been suspended successfully.`, 'success');
            closeModal();
        }
    );
}

// High Priority Post Actions
function resolvePost(button) {
    const postCard = button.closest('.priority-post-card');
    const postTitle = postCard.querySelector('h3').textContent;
    
    showConfirmModal(
        'Mark Post as Resolved',
        `Are you sure you want to mark "${postTitle}" as resolved? This action cannot be undone.`,
        function() {
            // Add resolved styling
            postCard.style.opacity = '0.6';
            postCard.style.transform = 'scale(0.98)';
            
            // Update button
            button.innerHTML = '<i class="fas fa-check"></i> Resolved';
            button.style.backgroundColor = 'var(--success-color)';
            button.disabled = true;
            
            showNotification('Post marked as resolved successfully.', 'success');
            closeModal();
        }
    );
}

function schedulePostMeeting(button) {
    const postCard = button.closest('.priority-post-card');
    const postTitle = postCard.querySelector('h3').textContent;
    
    showModal('Schedule Meeting', `
        <form class="schedule-meeting-form">
            <div class="form-group">
                <label>Related Issue:</label>
                <input type="text" value="${postTitle}" readonly>
            </div>
            <div class="form-group">
                <label>Meeting Title:</label>
                <input type="text" value="Discussion: ${postTitle}" required>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label>Date:</label>
                    <input type="date" required>
                </div>
                <div class="form-group">
                    <label>Time:</label>
                    <input type="time" required>
                </div>
            </div>
            <div class="form-group">
                <label>Meeting Description:</label>
                <textarea rows="3" placeholder="Enter meeting agenda and details..." required></textarea>
            </div>
            <div class="modal-actions">
                <button type="button" onclick="closeModal()" class="btn-secondary">Cancel</button>
                <button type="submit" class="btn-primary">
                    <i class="fas fa-calendar-plus"></i> Schedule Meeting
                </button>
            </div>
        </form>
    `);
}

// Modal Functions
function showModal(title, content) {
    // Remove existing modal
    const existingModal = document.querySelector('.admin-modal');
    if (existingModal) {
        existingModal.remove();
    }
    
    const modal = document.createElement('div');
    modal.className = 'admin-modal';
    modal.innerHTML = `
        <div class="modal-overlay" onclick="closeModal()"></div>
        <div class="modal-content">
            <div class="modal-header">
                <h3>${title}</h3>
                <button class="modal-close" onclick="closeModal()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="modal-body">
                ${content}
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    // Add modal styles
    const modalStyles = `
        .admin-modal {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.7);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 1000;
            animation: fadeIn 0.3s ease;
        }
        
        .modal-overlay {
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
        }
        
        .modal-content {
            background: var(--bg-secondary);
            border-radius: 1rem;
            max-width: 500px;
            width: 90%;
            max-height: 90vh;
            overflow-y: auto;
            position: relative;
            animation: slideIn 0.3s ease;
        }
        
        .modal-header {
            padding: 1.5rem;
            border-bottom: 1px solid var(--border-color);
            display: flex;
            justify-content: space-between;
            align-items: center;
            background: var(--gradient-primary);
            color: white;
            border-radius: 1rem 1rem 0 0;
        }
        
        .modal-close {
            background: transparent;
            border: none;
            color: white;
            font-size: 1.5rem;
            cursor: pointer;
            padding: 0.5rem;
            border-radius: 0.25rem;
        }
        
        .modal-close:hover {
            background: rgba(255, 255, 255, 0.2);
        }
        
        .modal-body {
            padding: 2rem;
        }
        
        @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
        }
        
        @keyframes slideIn {
            from { transform: translateY(-30px); opacity: 0; }
            to { transform: translateY(0); opacity: 1; }
        }
    `;
    
    // Add styles to head if not already present
    if (!document.querySelector('#admin-modal-styles')) {
        const styleSheet = document.createElement('style');
        styleSheet.id = 'admin-modal-styles';
        styleSheet.textContent = modalStyles;
        document.head.appendChild(styleSheet);
    }
    
    // Add form styles
    addFormStyles();
}

function showConfirmModal(title, message, onConfirm) {
    showModal(title, `
        <div class="confirm-modal">
            <p>${message}</p>
            <div class="modal-actions">
                <button type="button" onclick="closeModal()" class="btn-secondary">Cancel</button>
                <button type="button" onclick="(${onConfirm.toString()})()" class="btn-primary">Confirm</button>
            </div>
        </div>
    `);
}

function closeModal() {
    const modal = document.querySelector('.admin-modal');
    if (modal) {
        modal.style.animation = 'fadeOut 0.3s ease';
        setTimeout(() => {
            modal.remove();
        }, 300);
    }
}

// Add form styles
function addFormStyles() {
    const formStyles = `
        .edit-student-form .form-group,
        .schedule-meeting-form .form-group {
            margin-bottom: 1rem;
        }
        
        .edit-student-form label,
        .schedule-meeting-form label {
            display: block;
            margin-bottom: 0.5rem;
            font-weight: 600;
            color: var(--text-primary);
        }
        
        .edit-student-form input,
        .edit-student-form select,
        .schedule-meeting-form input,
        .schedule-meeting-form textarea {
            width: 100%;
            padding: 0.75rem;
            border: 1px solid var(--border-color);
            border-radius: 0.5rem;
            background: var(--bg-tertiary);
            color: var(--text-primary);
        }
        
        .form-row {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 1rem;
        }
        
        .modal-actions {
            display: flex;
            gap: 1rem;
            justify-content: flex-end;
            margin-top: 1.5rem;
        }
        
        .btn-primary, .btn-secondary {
            padding: 0.75rem 1.5rem;
            border: none;
            border-radius: 0.5rem;
            cursor: pointer;
            font-weight: 600;
            display: flex;
            align-items: center;
            gap: 0.5rem;
        }
        
        .btn-primary {
            background: var(--accent-color);
            color: white;
        }
        
        .btn-secondary {
            background: var(--bg-tertiary);
            color: var(--text-secondary);
            border: 1px solid var(--border-color);
        }
        
        .student-profile-modal .profile-header {
            text-align: center;
            margin-bottom: 1.5rem;
        }
        
        .profile-avatar-large {
            width: 80px;
            height: 80px;
            border-radius: 50%;
            background: var(--gradient-primary);
            display: flex;
            align-items: center;
            justify-content: center;
            margin: 0 auto 1rem;
            font-size: 2rem;
            color: white;
        }
        
        .profile-details .detail-item {
            padding: 0.75rem 0;
            border-bottom: 1px solid var(--border-color);
        }
        
        .confirm-modal {
            text-align: center;
        }
        
        .confirm-modal p {
            margin-bottom: 2rem;
            color: var(--text-secondary);
            line-height: 1.6;
        }
    `;
    
    if (!document.querySelector('#admin-form-styles')) {
        const styleSheet = document.createElement('style');
        styleSheet.id = 'admin-form-styles';
        styleSheet.textContent = formStyles;
        document.head.appendChild(styleSheet);
    }
}

// Update dashboard stats
function updateDashboardStats() {
    // Animate numbers
    const statNumbers = document.querySelectorAll('.stat-info h3');
    statNumbers.forEach(stat => {
        const finalNumber = parseInt(stat.textContent.replace(',', ''));
        animateNumber(stat, finalNumber);
    });
}

function animateNumber(element, finalNumber) {
    let currentNumber = 0;
    const increment = finalNumber / 50;
    const timer = setInterval(() => {
        currentNumber += increment;
        if (currentNumber >= finalNumber) {
            element.textContent = finalNumber.toLocaleString();
            clearInterval(timer);
        } else {
            element.textContent = Math.floor(currentNumber).toLocaleString();
        }
    }, 30);
}

// Add card animations
function addCardAnimations() {
    const cards = document.querySelectorAll('.stat-card, .priority-post-card');
    cards.forEach((card, index) => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(20px)';
        
        setTimeout(() => {
            card.style.transition = 'all 0.6s ease';
            card.style.opacity = '1';
            card.style.transform = 'translateY(0)';
        }, index * 100);
    });
}

// Notification function
function showNotification(message, type = 'info') {
    const existingNotification = document.querySelector('.admin-notification');
    if (existingNotification) {
        existingNotification.remove();
    }
    
    const notification = document.createElement('div');
    notification.className = `admin-notification ${type}`;
    notification.innerHTML = `
        <i class="fas ${type === 'success' ? 'fa-check-circle' : type === 'error' ? 'fa-exclamation-circle' : 'fa-info-circle'}"></i>
        <span>${message}</span>
    `;
    
    notification.style.cssText = `
        position: fixed;
        top: 20px;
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
    
    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => {
            notification.remove();
        }, 300);
    }, 3000);
}

// Add Admin Remark Function
async function addAdminRemark(postId) {
    const remarkType = document.getElementById(`remarkType-${postId}`).value;
    const remarkText = document.getElementById(`adminRemark-${postId}`).value.trim();
    
    if (!remarkText) {
        showNotification('Please enter a remark before saving', 'error');
        return;
    }
    
    const remarkData = {
        type: remarkType,
        remark: remarkText
    };
    
    try {
        const response = await fetch(`/admin/posts/${postId}/remark`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(remarkData)
        });
        
        const result = await response.json();
        
        if (result.success) {
            showNotification('Admin remark saved successfully!', 'success');
            // Optionally refresh the page or update UI
            setTimeout(() => {
                location.reload();
            }, 1500);
        } else {
            showNotification(result.error || 'Failed to save remark', 'error');
        }
    } catch (error) {
        console.error('Error saving admin remark:', error);
        showNotification('Network error occurred', 'error');
    }
}