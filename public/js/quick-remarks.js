// Quick Remarks JavaScript Functions
console.log('Quick Remarks Script Loaded');

function quickRemarkAPI(postId, message) {
    console.log('Quick Remark API called:', postId, message);
    if(confirm('Add remark: ' + message + '?')) {
        var xhr = new XMLHttpRequest();
        xhr.open('POST', '/admin/posts/' + postId + '/moderate', true);
        xhr.setRequestHeader('Content-Type', 'application/json');
        xhr.onreadystatechange = function() {
            if (xhr.readyState === 4) {
                if (xhr.status === 200) {
                    var response = JSON.parse(xhr.responseText);
                    if (response.success) {
                        alert('✅ Remark added successfully!');
                        location.reload();
                    } else {
                        alert('❌ Error: ' + (response.error || 'Failed to add remark'));
                    }
                } else {
                    alert('❌ Network error occurred');
                }
            }
        };
        xhr.send(JSON.stringify({
            action: 'approve',
            adminNotes: message
        }));
    }
}

function quickRemarkSolved(postId) {
    console.log('Quick Remark SOLVED called:', postId);
    if(confirm('Mark this post as SOLVED?')) {
        var xhr = new XMLHttpRequest();
        xhr.open('POST', '/admin/posts/' + postId + '/moderate', true);
        xhr.setRequestHeader('Content-Type', 'application/json');
        xhr.onreadystatechange = function() {
            if (xhr.readyState === 4) {
                if (xhr.status === 200) {
                    var response = JSON.parse(xhr.responseText);
                    if (response.success) {
                        alert('✅ Post marked as SOLVED!');
                        location.reload();
                    } else {
                        alert('❌ Error: ' + (response.error || 'Failed'));
                    }
                } else {
                    alert('❌ Network error');
                }
            }
        };
        xhr.send(JSON.stringify({
            action: 'resolve',
            adminNotes: 'Issue has been resolved. Thank you for reporting!'
        }));
    }
}

function quickRemarkCustom(postId) {
    console.log('Quick Remark CUSTOM called:', postId);
    var message = prompt('Enter your custom admin message:');
    if (message && message.trim()) {
        quickRemarkAPI(postId, message.trim());
    }
}

// Make functions globally available
window.quickRemarkAPI = quickRemarkAPI;
window.quickRemarkSolved = quickRemarkSolved;
window.quickRemarkCustom = quickRemarkCustom;

console.log('✅ Quick Remarks functions loaded successfully');