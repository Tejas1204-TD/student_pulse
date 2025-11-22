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
    
    // Add fade-in animation to posts
    const posts = document.querySelectorAll('.post-card');
    posts.forEach((post, index) => {
        setTimeout(() => {
            post.classList.add('fade-in');
        }, index * 100);
    });
});

// Upvote functionality
async function toggleUpvote(button, postId) {
    const upvoteCount = button.querySelector('.upvote-count');
    const currentCount = parseInt(upvoteCount.textContent);
    
    // Prevent multiple clicks
    if (button.disabled) return;
    button.disabled = true;
    
    try {
        // Call server to update vote count
        const response = await fetch(`/api/posts/upvote/${postId}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            }
        });
        
        const result = await response.json();
        
        if (result.success) {
            // Update UI with server response
            upvoteCount.textContent = result.newVoteCount;
            button.classList.add('upvoted');
            button.style.transform = 'scale(1.1)';
            setTimeout(() => {
                button.style.transform = 'scale(1)';
            }, 200);
            
            // Update priority badge based on votes
            updatePriorityBadge(button.closest('.post-card'), result.newVoteCount);
            
            // Show success message
            showNotification('Vote recorded successfully!', 'success');
            console.log(`✅ Vote recorded for post ${postId}`);
        } else {
            // Handle already voted case
            if (result.alreadyVoted) {
                button.classList.add('upvoted');
                showNotification('You have already voted on this post', 'info');
            } else {
                showNotification(result.error || 'Failed to record vote', 'error');
            }
            console.error('❌ Failed to record vote:', result.error);
        }
    } catch (error) {
        console.error('❌ Error recording vote:', error);
        // Revert UI changes if error
        upvoteCount.textContent = currentCount;
    } finally {
        button.disabled = false;
    }
}

// Update priority badge based on vote count
function updatePriorityBadge(postCard, voteCount) {
    const priorityBadge = postCard.querySelector('.priority-badge');
    
    if (voteCount >= 30) {
        priorityBadge.className = 'priority-badge high';
        priorityBadge.textContent = 'High Priority';
    } else if (voteCount >= 15) {
        priorityBadge.className = 'priority-badge medium';
        priorityBadge.textContent = 'Medium Priority';
    } else {
        priorityBadge.className = 'priority-badge low';
        priorityBadge.textContent = 'Low Priority';
    }
}

// Comments functionality
function toggleComments(button) {
    const postCard = button.closest('.post-card');
    const commentsSection = postCard.querySelector('.comments-section');
    
    if (commentsSection.style.display === 'none' || !commentsSection.style.display) {
        commentsSection.style.display = 'block';
        commentsSection.style.animation = 'fadeIn 0.3s ease-in-out';
        button.style.backgroundColor = 'var(--bg-tertiary)';
    } else {
        commentsSection.style.display = 'none';
        button.style.backgroundColor = 'transparent';
    }
}

// Add comment functionality
document.addEventListener('click', function(e) {
    if (e.target.classList.contains('comment-submit-btn') || e.target.closest('.comment-submit-btn')) {
        const submitBtn = e.target.closest('.comment-submit-btn');
        const input = submitBtn.previousElementSibling;
        const commentText = input.value.trim();
        
        if (commentText) {
            const postCard = submitBtn.closest('.post-card');
            const postId = postCard.getAttribute('data-post-id');
            
            if (postId) {
                addNewCommentToServer(postId, commentText, submitBtn.closest('.comments-section'));
                input.value = '';
            }
        }
    }
});

// Add new comment to server and update UI
async function addNewCommentToServer(postId, commentText, commentsSection) {
    try {
        // Show loading state
        const submitBtn = commentsSection.querySelector('.comment-submit-btn');
        const originalText = submitBtn.innerHTML;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
        submitBtn.disabled = true;

        // Send comment to server
        const response = await fetch(`/api/posts/comment/${postId}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ commentText })
        });

        const result = await response.json();
        
        if (result.success) {
            // Add comment to UI with proper user permissions
            addCommentToUI(commentsSection, result.comment, window.currentUserId, window.currentUserRole);
            
            // Update comment count
            const postCard = commentsSection.closest('.post-card');
            updateCommentCount(postCard, 1);
            
            // Show success message
            showNotification('Comment added successfully!', 'success');
        } else {
            showNotification(result.message || 'Failed to add comment', 'error');
        }
        
        // Reset button
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
        
    } catch (error) {
        console.error('Error adding comment:', error);
        showNotification('Failed to add comment', 'error');
        
        // Reset button
        const submitBtn = commentsSection.querySelector('.comment-submit-btn');
        submitBtn.innerHTML = '<i class="fas fa-paper-plane"></i>';
        submitBtn.disabled = false;
    }
}

// Add comment to UI
function addCommentToUI(commentsSection, comment, currentUserId = null, currentUserRole = null) {
    const addCommentDiv = commentsSection.querySelector('.add-comment');
    const newComment = document.createElement('div');
    newComment.className = 'comment';
    newComment.setAttribute('data-comment-id', comment.id);
    
    const timeAgo = formatTimeAgo(new Date(comment.created_at));
    const displayName = comment.display_name || (comment.is_own_comment ? 'You' : 'Anonymous Student');
    
    // Check if user can delete this comment (own comment or admin)
    const canDelete = comment.is_own_comment || currentUserRole === 'admin';
    
    const deleteButton = canDelete ? `
        <button class="comment-delete-btn" onclick="deleteComment(${comment.id}, this)" 
                style="background: none; border: none; color: #dc3545; cursor: pointer; padding: 2px 6px; border-radius: 3px; font-size: 12px; margin-left: 10px;"
                title="Delete comment">
            <i class="fas fa-trash"></i>
        </button>
    ` : '';
    
    newComment.innerHTML = `
        <div class="comment-avatar">
            <i class="fas fa-user"></i>
        </div>
        <div class="comment-content">
            <div class="comment-header" style="display: flex; align-items: center; justify-content: space-between;">
                <strong>${displayName}:</strong>
                ${deleteButton}
            </div>
            <div class="comment-text">${comment.comment_text}</div>
            <span class="comment-time">${timeAgo}</span>
        </div>
    `;
    
    // Insert before the add comment section
    commentsSection.insertBefore(newComment, addCommentDiv);
    
    // Add animation
    newComment.style.opacity = '0';
    newComment.style.transform = 'translateY(20px)';
    setTimeout(() => {
        newComment.style.opacity = '1';
        newComment.style.transform = 'translateY(0)';
        newComment.style.transition = 'all 0.3s ease';
    }, 10);
    const currentCount = parseInt(commentBtn.textContent.match(/\d+/)[0]);
    commentBtn.textContent = `${currentCount + 1} comments`;
}

// Handle Enter key in comment input
document.addEventListener('keypress', function(e) {
    if (e.target.matches('.add-comment input') && e.key === 'Enter') {
        const submitBtn = e.target.nextElementSibling;
        submitBtn.click();
    }
});

// Smooth scroll for navigation links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

// Navbar now stays fixed at top - auto-hide functionality removed for consistency

// Add hover effects to cards
document.querySelectorAll('.post-card, .profile-card, .sidebar-card').forEach(card => {
    card.addEventListener('mouseenter', function() {
        this.style.transition = 'all 0.3s ease';
    });
});

// Posts are now created from profile page

// Function to add new post to feed
function addPostToFeed(post) {
    const mainFeed = document.querySelector('.main-feed');
    const newPostHTML = `
        <article class="post-card fade-in">
            <div class="post-header">
                <div class="author-info">
                    <div class="author-avatar">
                        <i class="fas fa-user"></i>
                    </div>
                    <div class="author-details">
                        <h4>${post.author}</h4>
                        <span class="post-time"><i class="fas fa-clock"></i> ${post.timestamp}</span>
                    </div>
                </div>
                <div class="post-options">
                    <i class="fas fa-ellipsis-h"></i>
                </div>
            </div>
            
            <div class="post-content">
                <div class="post-category">
                    <span class="category-badge">${post.relatedTo.charAt(0).toUpperCase() + post.relatedTo.slice(1)}</span>
                </div>
                <h3>${post.title}</h3>
                <p>${post.description}</p>
                ${post.image ? `<div class="post-image"><img src="${post.image}" alt="Post image"></div>` : ''}
            </div>
            
            <div class="post-actions">
                <button class="action-btn upvote-btn" onclick="toggleUpvote(this)">
                    <i class="fas fa-arrow-up"></i>
                    <span>${post.votes}</span>
                </button>
                <button class="action-btn comment-btn" onclick="toggleComments(this)">
                    <i class="fas fa-comment"></i>
                    <span>${post.comments}</span>
                </button>
                <button class="action-btn share-btn">
                    <i class="fas fa-share"></i>
                    <span>Share</span>
                </button>
            </div>
            
            <div class="comments-section" style="display: none;">
                <div class="comment-input">
                    <input type="text" placeholder="Write a comment...">
                    <button class="comment-submit-btn">
                        <i class="fas fa-paper-plane"></i>
                    </button>
                </div>
            </div>
        </article>
    `;
    
    // Insert at the beginning of the feed
    mainFeed.insertAdjacentHTML('afterbegin', newPostHTML);
    
    // Add animation to new post
    const newPostElement = mainFeed.firstElementChild;
    setTimeout(() => {
        newPostElement.classList.add('fade-in');
    }, 100);
}

// Notification function
function showNotification(message, type = 'info') {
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
    
    // Add styles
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
    
    // Auto remove after 3 seconds
    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => {
            notification.remove();
        }, 300);
    }, 3000);
}

// Update comment count in post card
function updateCommentCount(postCard, increment) {
    const commentBtn = postCard.querySelector('.comment-btn span');
    if (commentBtn) {
        const currentText = commentBtn.textContent;
        const currentCount = parseInt(currentText.match(/\d+/) || [0])[0];
        const newCount = currentCount + increment;
        commentBtn.textContent = `${newCount} comments`;
    }
}

// Format time ago
function formatTimeAgo(date) {
    const now = new Date();
    const diff = now - date;
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    
    if (seconds < 60) return 'just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString();
}

// Load comments for all posts when page loads
async function loadAllComments() {
    const postCards = document.querySelectorAll('.post-card[data-post-id]');
    
    for (const postCard of postCards) {
        const postId = postCard.getAttribute('data-post-id');
        if (postId) {
            await loadCommentsForPost(postId, postCard);
        }
    }
}

// Load comments for a specific post
async function loadCommentsForPost(postId, postCard) {
    try {
        const response = await fetch(`/api/posts/comments/${postId}`);
        const result = await response.json();
        
        if (result.success && result.comments) {
            const commentsSection = postCard.querySelector('.comments-section');
            if (commentsSection) {
                // Clear existing comments (except add-comment section)
                const existingComments = commentsSection.querySelectorAll('.comment');
                existingComments.forEach(comment => comment.remove());
                
                // Get current user info (assuming it's available globally)
                const currentUserId = result.current_user_id;
                const currentUserRole = window.currentUserRole; // We'll set this globally
                
                // Add comments to UI with user permissions
                result.comments.forEach(comment => {
                    addCommentToUI(commentsSection, comment, currentUserId, currentUserRole);
                });
                
                // Update comment count to match actual loaded comments
                const commentCount = result.comments.length;
                const commentBtn = postCard.querySelector('.comment-btn span');
                if (commentBtn) {
                    commentBtn.textContent = `${commentCount} comments`;
                }
            }
        }
    } catch (error) {
        console.error('Error loading comments for post:', postId, error);
    }
}

// Delete comment function
async function deleteComment(commentId, buttonElement) {
    if (!confirm('Are you sure you want to delete this comment?')) {
        return;
    }

    try {
        // Show loading state
        const originalContent = buttonElement.innerHTML;
        buttonElement.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
        buttonElement.disabled = true;

        const response = await fetch(`/api/comments/${commentId}`, {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json'
            }
        });

        const result = await response.json();

        if (result.success) {
            // Remove the comment from UI with animation
            const commentElement = buttonElement.closest('.comment');
            commentElement.style.transition = 'all 0.3s ease';
            commentElement.style.transform = 'translateX(-100%)';
            commentElement.style.opacity = '0';
            
            setTimeout(() => {
                commentElement.remove();
                
                // Update comment count
                const postCard = commentElement.closest('.post-card');
                updateCommentCount(postCard, -1);
            }, 300);

            showNotification('Comment deleted successfully!', 'success');
        } else {
            showNotification(result.message || 'Failed to delete comment', 'error');
            // Reset button
            buttonElement.innerHTML = originalContent;
            buttonElement.disabled = false;
        }
    } catch (error) {
        console.error('Error deleting comment:', error);
        showNotification('Failed to delete comment', 'error');
        
        // Reset button
        buttonElement.innerHTML = originalContent;
        buttonElement.disabled = false;
    }
}

// Load comments when page loads
document.addEventListener('DOMContentLoaded', function() {
    loadAllComments();
});