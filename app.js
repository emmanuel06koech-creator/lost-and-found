// TraceBack - Main Application Logic

// Wait for Supabase to be loaded
function waitForSupabase() {
    return new Promise((resolve) => {
        if (typeof supabase !== 'undefined' && supabase) {
            resolve(supabase);
        } else if (typeof window.supabase !== 'undefined' && window.supabase) {
            resolve(window.supabase);
        } else {
            // Check every 100ms for Supabase
            const checkInterval = setInterval(() => {
                if (typeof window.supabase !== 'undefined' && window.supabase) {
                    clearInterval(checkInterval);
                    resolve(window.supabase);
                }
            }, 100);
            
            // Timeout after 5 seconds
            setTimeout(() => {
                clearInterval(checkInterval);
                console.error('Supabase library not loaded');
                resolve(null);
            }, 5000);
        }
    });
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', async () => {
    // Wait for Supabase to be available
    await waitForSupabase();
    
    // Check current page and initialize appropriate functionality
    const path = window.location.pathname;
    const hash = window.location.hash;
    const page = path.split('/').pop() || window.location.href.split('/').pop() || 'index.html';
    
    // Also check if we're on a specific page by checking for form IDs
    const hasLoginForm = document.getElementById('loginForm');
    const hasRegisterForm = document.getElementById('registerForm');
    const hasReportForm = document.getElementById('reportForm');
    const hasItemDetail = document.getElementById('itemDetail');
    const hasDashboard = document.getElementById('userItems');

    // Initialize based on page or form presence
    if (hasLoginForm || page.includes('login')) {
        initLoginPage();
    } else if (hasRegisterForm || page.includes('register')) {
        initRegisterPage();
    } else if (hasReportForm || page.includes('report')) {
        await initReportPage();
    } else if (hasItemDetail || page.includes('item')) {
        await initItemPage();
    } else if (hasDashboard || page.includes('dashboard')) {
        await initDashboardPage();
    } else if (page === 'index.html' || page === '' || page.includes('index')) {
        await initHomePage();
    }

    // Initialize navigation
    initNavigation();
});

// ==================== AUTHENTICATION ====================
// Authentication functions are now in auth.js
// Functions are called via: initLoginPage(), initRegisterPage(), logout()

// ==================== ITEMS ====================

/**
 * Initialize home page
 */
async function initHomePage() {
    await loadItems();
    
    // Setup search
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        const debouncedSearch = debounce(loadItems, 300);
        searchInput.addEventListener('input', debouncedSearch);
    }

    // Setup filters
    const categoryFilter = document.getElementById('categoryFilter');
    const typeFilter = document.getElementById('typeFilter');
    const locationFilter = document.getElementById('locationFilter');

    if (categoryFilter) {
        categoryFilter.addEventListener('change', loadItems);
    }
    if (typeFilter) {
        typeFilter.addEventListener('change', loadItems);
    }
    if (locationFilter) {
        locationFilter.addEventListener('change', loadItems);
    }
}

/**
 * Load and display items
 */
async function loadItems() {
    const itemsContainer = document.getElementById('itemsContainer');
    if (!itemsContainer) return;

    showLoading(itemsContainer);

    // Get filter values
    const searchTerm = document.getElementById('searchInput')?.value || '';
    const category = document.getElementById('categoryFilter')?.value || '';
    const type = document.getElementById('typeFilter')?.value || '';
    const location = document.getElementById('locationFilter')?.value || '';

    // Build query
    let query = supabase
        .from('items')
        .select(`
            *,
            profiles:user_id (
                name,
                phone
            )
        `)
        .eq('status', 'active')
        .order('created_at', { ascending: false });

    // Apply filters
    if (type) {
        query = query.eq('type', type);
    }
    if (category) {
        query = query.eq('category', category);
    }
    if (location) {
        query = query.ilike('location', `%${location}%`);
    }

    const { data: items, error } = await query;

    hideLoading(itemsContainer);

    if (error) {
        console.error('Error loading items:', error);
        itemsContainer.innerHTML = '<div class="empty-state"><h3>Error loading items</h3><p>Please try again later.</p></div>';
        return;
    }

    // Filter by search term if provided
    let filteredItems = items || [];
    if (searchTerm) {
        filteredItems = filteredItems.filter(item => 
            item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            item.description.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }

    if (filteredItems.length === 0) {
        itemsContainer.innerHTML = '<div class="empty-state"><h3>No items found</h3><p>Try adjusting your search or filters.</p></div>';
        return;
    }

    // Render items
    itemsContainer.innerHTML = filteredItems.map(item => createItemCard(item)).join('');
}

/**
 * Create item card HTML
 */
function createItemCard(item) {
    const badgeClass = item.type === 'lost' ? 'badge-lost' : 'badge-found';
    const badgeText = item.type === 'lost' ? 'Lost' : 'Found';
    const photoUrl = item.photo_url || 'https://via.placeholder.com/300x200?text=No+Image';
    
    return `
        <a href="item.html?id=${item.id}" class="item-card">
            <img src="${photoUrl}" alt="${item.title}" class="item-card-image" onerror="this.src='https://via.placeholder.com/300x200?text=No+Image'">
            <div class="item-card-content">
                <div class="item-card-header">
                    <h3 class="item-card-title">${escapeHtml(item.title)}</h3>
                    <span class="item-badge ${badgeClass}">${badgeText}</span>
                </div>
                <p class="item-card-description">${escapeHtml(item.description)}</p>
                <div class="item-card-meta">
                    <span>📍 ${escapeHtml(item.location)}</span>
                    <span>📁 ${escapeHtml(item.category)}</span>
                    <span>📅 ${formatDate(item.date_event)}</span>
                </div>
            </div>
        </a>
    `;
}

/**
 * Initialize report page
 */
async function initReportPage() {
    // Check authentication
    if (!(await requireAuth())) return;

    const reportForm = document.getElementById('reportForm');
    if (!reportForm) return;

    let selectedFile = null;
    const fileInput = document.getElementById('photo');
    const filePreview = document.getElementById('filePreview');

    // Handle file selection
    if (fileInput) {
        fileInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                selectedFile = file;
                const reader = new FileReader();
                reader.onload = (e) => {
                    if (filePreview) {
                        filePreview.src = e.target.result;
                        filePreview.style.display = 'block';
                    }
                };
                reader.readAsDataURL(file);
            }
        });
    }

    // Handle form submission
    reportForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const submitBtn = reportForm.querySelector('button[type="submit"]');
        submitBtn.disabled = true;
        submitBtn.textContent = 'Posting...';

        const user = await getCurrentUser();
        if (!user) {
            showNotification('Please log in to post an item', 'error');
            window.location.href = 'login.html';
            return;
        }

        // Get form values
        const type = document.querySelector('input[name="type"]:checked')?.value;
        const title = document.getElementById('title').value;
        const description = document.getElementById('description').value;
        const category = document.getElementById('category').value;
        const location = document.getElementById('location').value;
        const dateEvent = document.getElementById('dateEvent').value;

        // Upload photo if selected
        let photoUrl = null;
        if (selectedFile) {
            const fileExt = selectedFile.name.split('.').pop();
            const fileName = `${user.id}/${Date.now()}.${fileExt}`;
            
            const { data: uploadData, error: uploadError } = await supabase.storage
                .from('item-images')
                .upload(fileName, selectedFile);

            if (uploadError) {
                showNotification('Error uploading image: ' + uploadError.message, 'error');
                submitBtn.disabled = false;
                submitBtn.textContent = 'Post Item';
                return;
            }

            // Get public URL
            const { data: urlData } = supabase.storage
                .from('item-images')
                .getPublicUrl(fileName);
            
            photoUrl = urlData.publicUrl;
        }

        // Insert item
        const { data, error } = await supabase
            .from('items')
            .insert({
                user_id: user.id,
                type: type,
                title: title,
                description: description,
                category: category,
                location: location,
                date_event: dateEvent,
                photo_url: photoUrl,
                status: 'active'
            })
            .select()
            .single();

        if (error) {
            showNotification('Error posting item: ' + error.message, 'error');
            submitBtn.disabled = false;
            submitBtn.textContent = 'Post Item';
        } else {
            showNotification('Item posted successfully!', 'success');
            setTimeout(() => {
                window.location.href = `item.html?id=${data.id}`;
            }, 1000);
        }
    });
}

/**
 * Initialize item detail page
 */
async function initItemPage() {
    const itemId = getUrlParameter('id');
    if (!itemId) {
        window.location.href = 'index.html';
        return;
    }

    await loadItemDetails(itemId);
    initClaimForm(itemId);
}

/**
 * Load item details
 */
async function loadItemDetails(itemId) {
    const { data: item, error } = await supabase
        .from('items')
        .select(`
            *,
            profiles:user_id (
                name,
                phone
            )
        `)
        .eq('id', itemId)
        .single();

    if (error || !item) {
        showNotification('Item not found', 'error');
        setTimeout(() => window.location.href = 'index.html', 2000);
        return;
    }

    // Render item details
    const container = document.getElementById('itemDetail');
    if (!container) return;

    const badgeClass = item.type === 'lost' ? 'badge-lost' : 'badge-found';
    const badgeText = item.type === 'lost' ? 'Lost' : 'Found';
    const photoUrl = item.photo_url || 'https://via.placeholder.com/800x500?text=No+Image';
    const profile = item.profiles || {};

    container.innerHTML = `
        <div class="item-detail">
            <div class="item-detail-header">
                <h1>${escapeHtml(item.title)}</h1>
                <span class="item-badge ${badgeClass}">${badgeText}</span>
            </div>
            <img src="${photoUrl}" alt="${item.title}" class="item-detail-image" onerror="this.src='https://via.placeholder.com/800x500?text=No+Image'">
            <div class="item-detail-content">
                <div class="item-detail-section">
                    <h3>Description</h3>
                    <p>${escapeHtml(item.description)}</p>
                </div>
                <div class="item-detail-meta">
                    <div class="meta-item">
                        <span class="meta-label">Category</span>
                        <span class="meta-value">${escapeHtml(item.category)}</span>
                    </div>
                    <div class="meta-item">
                        <span class="meta-label">Location</span>
                        <span class="meta-value">${escapeHtml(item.location)}</span>
                    </div>
                    <div class="meta-item">
                        <span class="meta-label">Date</span>
                        <span class="meta-value">${formatDate(item.date_event)}</span>
                    </div>
                    <div class="meta-item">
                        <span class="meta-label">Status</span>
                        <span class="meta-value">${escapeHtml(item.status)}</span>
                    </div>
                </div>
                <div class="contact-section">
                    <h3>Contact Information</h3>
                    <div class="contact-info">
                        <p><strong>Name:</strong> ${escapeHtml(profile.name || 'N/A')}</p>
                        <p><strong>Phone:</strong> ${escapeHtml(profile.phone || 'N/A')}</p>
                    </div>
                </div>
            </div>
        </div>
    `;

    // Show claim button if user is logged in and not the owner
    const user = await getCurrentUser();
    if (user && user.id !== item.user_id) {
        const claimSection = document.createElement('div');
        claimSection.className = 'form-container';
        claimSection.innerHTML = `
            <h2>Claim This Item</h2>
            <form id="claimForm">
                <div class="form-group">
                    <label for="claimMessage">Message</label>
                    <textarea id="claimMessage" placeholder="Tell the owner why you think this is your item..." required></textarea>
                </div>
                <button type="submit" class="btn btn-primary">Submit Claim</button>
            </form>
        `;
        container.appendChild(claimSection);
    }
}

/**
 * Initialize claim form
 */
function initClaimForm(itemId) {
    const claimForm = document.getElementById('claimForm');
    if (!claimForm) return;

    claimForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const user = await getCurrentUser();
        if (!user) {
            showNotification('Please log in to claim an item', 'error');
            window.location.href = 'login.html';
            return;
        }

        const message = document.getElementById('claimMessage').value;
        const submitBtn = claimForm.querySelector('button[type="submit"]');
        submitBtn.disabled = true;
        submitBtn.textContent = 'Submitting...';

        const { error } = await supabase
            .from('claims')
            .insert({
                item_id: itemId,
                claimant_id: user.id,
                message: message,
                status: 'pending'
            });

        if (error) {
            showNotification('Error submitting claim: ' + error.message, 'error');
            submitBtn.disabled = false;
            submitBtn.textContent = 'Submit Claim';
        } else {
            showNotification('Claim submitted successfully! The owner will be notified.', 'success');
            claimForm.reset();
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 2000);
        }
    });
}

/**
 * Initialize dashboard page
 */
async function initDashboardPage() {
    if (!(await requireAuth())) return;

    const user = await getCurrentUser();
    if (!user) return;

    await loadUserItems(user.id);
    await loadUserStats(user.id);
}

/**
 * Load user's items
 */
async function loadUserItems(userId) {
    const itemsContainer = document.getElementById('userItems');
    if (!itemsContainer) return;

    showLoading(itemsContainer);

    const { data: items, error } = await supabase
        .from('items')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

    hideLoading(itemsContainer);

    if (error) {
        console.error('Error loading user items:', error);
        itemsContainer.innerHTML = '<div class="empty-state"><h3>Error loading items</h3></div>';
        return;
    }

    if (!items || items.length === 0) {
        itemsContainer.innerHTML = '<div class="empty-state"><h3>No items posted yet</h3><p>Start by reporting a lost or found item!</p></div>';
        return;
    }

    itemsContainer.innerHTML = items.map(item => createDashboardItemCard(item)).join('');

    // Attach event listeners
    items.forEach(item => {
        attachItemActions(item.id);
    });
}

/**
 * Create dashboard item card
 */
function createDashboardItemCard(item) {
    const badgeClass = item.type === 'lost' ? 'badge-lost' : 'badge-found';
    const badgeText = item.type === 'lost' ? 'Lost' : 'Found';
    const statusBadge = item.status === 'active' ? 'badge-found' : 'badge-returned';
    const photoUrl = item.photo_url || 'https://via.placeholder.com/300x200?text=No+Image';

    return `
        <div class="item-card" data-item-id="${item.id}">
            <img src="${photoUrl}" alt="${item.title}" class="item-card-image" onerror="this.src='https://via.placeholder.com/300x200?text=No+Image'">
            <div class="item-card-content">
                <div class="item-card-header">
                    <h3 class="item-card-title">${escapeHtml(item.title)}</h3>
                    <div>
                        <span class="item-badge ${badgeClass}">${badgeText}</span>
                        <span class="item-badge ${statusBadge}">${item.status}</span>
                    </div>
                </div>
                <p class="item-card-description">${escapeHtml(item.description)}</p>
                <div class="item-card-meta">
                    <span>📍 ${escapeHtml(item.location)}</span>
                    <span>📁 ${escapeHtml(item.category)}</span>
                    <span>📅 ${formatDate(item.date_event)}</span>
                </div>
                <div class="dashboard-actions" style="margin-top: 1rem;">
                    <a href="item.html?id=${item.id}" class="btn btn-secondary btn-small">View</a>
                    ${item.status === 'active' ? `
                        <button class="btn btn-success btn-small" onclick="markAsReturned('${item.id}')">Mark as Returned</button>
                    ` : ''}
                    <button class="btn btn-danger btn-small" onclick="deleteItem('${item.id}')">Delete</button>
                </div>
            </div>
        </div>
    `;
}

/**
 * Attach action handlers to item cards
 */
function attachItemActions(itemId) {
    // Actions are handled via onclick in the HTML
}

/**
 * Delete item
 */
async function deleteItem(itemId) {
    if (!confirm('Are you sure you want to delete this item?')) return;

    const { error } = await supabase
        .from('items')
        .delete()
        .eq('id', itemId);

    if (error) {
        showNotification('Error deleting item: ' + error.message, 'error');
    } else {
        showNotification('Item deleted successfully', 'success');
        // Reload items
        const user = await getCurrentUser();
        if (user) {
            await loadUserItems(user.id);
            await loadUserStats(user.id);
        }
    }
}

/**
 * Mark item as returned
 */
async function markAsReturned(itemId) {
    const { error } = await supabase
        .from('items')
        .update({ status: 'returned' })
        .eq('id', itemId);

    if (error) {
        showNotification('Error updating item: ' + error.message, 'error');
    } else {
        showNotification('Item marked as returned', 'success');
        // Reload items
        const user = await getCurrentUser();
        if (user) {
            await loadUserItems(user.id);
            await loadUserStats(user.id);
        }
    }
}

/**
 * Load user statistics
 */
async function loadUserStats(userId) {
    const { data: items } = await supabase
        .from('items')
        .select('status, type')
        .eq('user_id', userId);

    const stats = {
        total: items?.length || 0,
        active: items?.filter(i => i.status === 'active').length || 0,
        returned: items?.filter(i => i.status === 'returned').length || 0,
        lost: items?.filter(i => i.type === 'lost').length || 0,
        found: items?.filter(i => i.type === 'found').length || 0
    };

    const statsContainer = document.getElementById('userStats');
    if (statsContainer) {
        statsContainer.innerHTML = `
            <div class="stat-card">
                <div class="stat-value">${stats.total}</div>
                <div class="stat-label">Total Items</div>
            </div>
            <div class="stat-card">
                <div class="stat-value">${stats.active}</div>
                <div class="stat-label">Active</div>
            </div>
            <div class="stat-card">
                <div class="stat-value">${stats.returned}</div>
                <div class="stat-label">Returned</div>
            </div>
            <div class="stat-card">
                <div class="stat-value">${stats.lost}</div>
                <div class="stat-label">Lost Items</div>
            </div>
            <div class="stat-card">
                <div class="stat-value">${stats.found}</div>
                <div class="stat-label">Found Items</div>
            </div>
        `;
    }
}

/**
 * Initialize navigation
 */
async function initNavigation() {
    const user = await getCurrentUser();
    const navLinks = document.getElementById('navLinks');
    
    if (navLinks) {
        if (user) {
            navLinks.innerHTML = `
                <a href="index.html">Home</a>
                <a href="report.html">Report Item</a>
                <a href="dashboard.html">Dashboard</a>
                <a href="#" onclick="logout(); return false;">Logout</a>
            `;
        } else {
            navLinks.innerHTML = `
                <a href="index.html">Home</a>
                <a href="login.html">Login</a>
                <a href="register.html">Register</a>
            `;
        }
    }
}

// Make functions available globally (logout is in auth.js)
window.deleteItem = deleteItem;
window.markAsReturned = markAsReturned;

/**
 * Escape HTML to prevent XSS
 */
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

