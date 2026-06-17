// Global Application State
let appData = {
    entries: [],
    filteredEntries: [],
    selectedType: 'all',
    searchQuery: '',
    sortOrder: 'desc' // 'desc' = Newest first, 'asc' = Oldest first
};

// SVG Icons for Category Badges
const ICONS = {
    feature: `<svg class="badge-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>`,
    announcement: `<svg class="badge-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>`,
    issue: `<svg class="badge-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>`,
    deprecation: `<svg class="badge-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>`,
    general: `<svg class="badge-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="2" x2="22" y2="6"></line><path d="M7.5 10.5L13.5 4.5L19.5 10.5L13.5 16.5L7.5 10.5Z"></path><path d="M2 22v-6h6"></path><path d="M2 16l10-10"></path></svg>`
};

// Document Elements
const elements = {
    loadingState: document.getElementById('loadingState'),
    errorState: document.getElementById('errorState'),
    errorMessage: document.getElementById('errorMessage'),
    emptyState: document.getElementById('emptyState'),
    notesTimeline: document.getElementById('notesTimeline'),
    searchInput: document.getElementById('searchInput'),
    clearSearchBtn: document.getElementById('clearSearchBtn'),
    typeFilters: document.getElementById('typeFilters'),
    sortOrder: document.getElementById('sortOrder'),
    themeToggleBtn: document.getElementById('themeToggleBtn'),
    retryBtn: document.getElementById('retryBtn'),
    refreshBtn: document.getElementById('refreshBtn'),
    
    // Stats elements
    statTotal: document.querySelector('#statTotal .stat-val'),
    statFeatures: document.querySelector('#statFeatures .stat-val'),
    statAnnouncements: document.querySelector('#statAnnouncements .stat-val'),
    statIssues: document.querySelector('#statIssues .stat-val'),
    statDeprecations: document.querySelector('#statDeprecations .stat-val')
};

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    setupEventListeners();
    setupTheme();
    fetchReleaseNotes();
});

// Setup Event Listeners
function setupEventListeners() {
    // Search input handler
    elements.searchInput.addEventListener('input', (e) => {
        appData.searchQuery = e.target.value.toLowerCase().trim();
        elements.clearSearchBtn.style.display = appData.searchQuery ? 'block' : 'none';
        filterAndRender();
    });

    // Clear search button
    elements.clearSearchBtn.addEventListener('click', () => {
        elements.searchInput.value = '';
        appData.searchQuery = '';
        elements.clearSearchBtn.style.display = 'none';
        filterAndRender();
    });

    // Category filter pills
    elements.typeFilters.addEventListener('click', (e) => {
        const pill = e.target.closest('.filter-pill');
        if (!pill) return;
        
        document.querySelectorAll('.filter-pill').forEach(btn => btn.classList.remove('active'));
        pill.classList.add('active');
        
        appData.selectedType = pill.dataset.type;
        filterAndRender();
    });

    // Sort order select
    elements.sortOrder.addEventListener('change', (e) => {
        appData.sortOrder = e.target.value;
        filterAndRender();
    });

    // Retry and Refresh buttons
    elements.retryBtn.addEventListener('click', () => fetchReleaseNotes());
    elements.refreshBtn.addEventListener('click', () => fetchReleaseNotes(true));

    // Theme toggle
    elements.themeToggleBtn.addEventListener('click', toggleTheme);
}

// Setup Light/Dark Theme Preference
function setupTheme() {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'light') {
        document.body.classList.remove('dark-theme');
        document.body.classList.add('light-theme');
    } else {
        document.body.classList.add('dark-theme');
    }
}

// Toggle Light/Dark Theme
function toggleTheme() {
    if (document.body.classList.contains('dark-theme')) {
        document.body.classList.remove('dark-theme');
        document.body.classList.add('light-theme');
        localStorage.setItem('theme', 'light');
    } else {
        document.body.classList.remove('light-theme');
        document.body.classList.add('dark-theme');
        localStorage.setItem('theme', 'dark');
    }
}

// Fetch Release Notes from Flask API
async function fetchReleaseNotes(forceRefresh = false) {
    showLoading();
    let url = '/api/release-notes';
    if (forceRefresh) {
        url += '?bypass_cache=true';
    }

    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`API returned status ${response.status}`);
        }
        const data = await response.json();
        
        if (data.error) {
            throw new Error(data.error);
        }

        appData.entries = data.entries || [];
        calculateStats();
        filterAndRender();
    } catch (error) {
        showError(error.message);
    }
}

// Compute Statistics based on Raw Data
function calculateStats() {
    let totals = {
        total: 0,
        feature: 0,
        announcement: 0,
        issue: 0,
        deprecation: 0
    };

    appData.entries.forEach(entry => {
        entry.items.forEach(item => {
            totals.total++;
            const typeKey = mapTypeToClass(item.type);
            if (totals[typeKey] !== undefined) {
                totals[typeKey]++;
            }
        });
    });

    // Animate stats counter
    animateCounter(elements.statTotal, totals.total);
    animateCounter(elements.statFeatures, totals.feature);
    animateCounter(elements.statAnnouncements, totals.announcement);
    animateCounter(elements.statIssues, totals.issue);
    animateCounter(elements.statDeprecations, totals.deprecation);
}

// Helper to animate counters elegantly
function animateCounter(element, targetValue) {
    if (!element) return;
    let current = 0;
    const duration = 800; // ms
    const stepTime = Math.max(Math.floor(duration / (targetValue || 1)), 15);
    
    // Clear any previous interval
    if (element._timer) clearInterval(element._timer);
    
    element._timer = setInterval(() => {
        if (current >= targetValue) {
            element.textContent = targetValue;
            clearInterval(element._timer);
        } else {
            // Accelerate slightly
            const diff = targetValue - current;
            current += Math.max(Math.ceil(diff / 8), 1);
            element.textContent = current;
        }
    }, stepTime);
}

// Map feed content H3 text to standardized UI classes/types
function mapTypeToClass(typeStr) {
    const lower = typeStr.toLowerCase();
    if (lower.includes('feature')) return 'feature';
    if (lower.includes('announcement')) return 'announcement';
    if (lower.includes('issue')) return 'issue';
    if (lower.includes('deprecation')) return 'deprecation';
    return 'general';
}

// Get Icon for Category
function getCategoryIcon(typeClass) {
    return ICONS[typeClass] || ICONS.general;
}

// Filter and Sort Data, then Render Timeline
function filterAndRender() {
    const { entries, selectedType, searchQuery, sortOrder } = appData;
    
    // Process matching entries and their items
    let filtered = [];

    entries.forEach(entry => {
        // Filter individual items within the entry
        const matchedItems = entry.items.filter(item => {
            const itemTypeClass = mapTypeToClass(item.type);
            
            // Category check
            const matchesCategory = (selectedType === 'all' || itemTypeClass === selectedType);
            
            // Search text check
            const matchesSearch = !searchQuery || 
                item.content.toLowerCase().includes(searchQuery) ||
                item.type.toLowerCase().includes(searchQuery) ||
                entry.date.toLowerCase().includes(searchQuery);

            return matchesCategory && matchesSearch;
        });

        if (matchedItems.length > 0) {
            filtered.push({
                ...entry,
                items: matchedItems
            });
        }
    });

    // Sort entries based on date (descending = newest first, ascending = oldest first)
    filtered.sort((a, b) => {
        // Convert dates (e.g. "June 16, 2026") or updated timestamps to compare
        const dateA = new Date(a.updated || a.date);
        const dateB = new Date(b.updated || b.date);
        return sortOrder === 'desc' ? dateB - dateA : dateA - dateB;
    });

    appData.filteredEntries = filtered;
    renderTimeline();
}

// Render the Timeline to DOM
function renderTimeline() {
    const { filteredEntries } = appData;
    const container = elements.notesTimeline;
    
    container.innerHTML = '';

    if (filteredEntries.length === 0) {
        showEmpty();
        return;
    }

    showTimeline();

    filteredEntries.forEach((entry, entryIndex) => {
        const dateGroup = document.createElement('div');
        dateGroup.className = 'timeline-date-group';
        
        // Marker dot
        const marker = document.createElement('div');
        marker.className = 'timeline-marker';
        dateGroup.appendChild(marker);

        // Header
        const header = document.createElement('div');
        header.className = 'timeline-date-header';
        
        const dateTitle = document.createElement('h2');
        dateTitle.textContent = entry.date;
        header.appendChild(dateTitle);
        
        if (entry.updated) {
            const formattedDate = new Date(entry.updated).toLocaleDateString(undefined, { 
                weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
            });
            const badge = document.createElement('span');
            badge.className = 'date-badge';
            badge.textContent = formattedDate;
            header.appendChild(badge);
        }
        
        dateGroup.appendChild(header);

        // Notes Container
        const notesContainer = document.createElement('div');
        notesContainer.className = 'notes-container';

        entry.items.forEach((item, itemIndex) => {
            const itemTypeClass = mapTypeToClass(item.type);
            const cardId = `note-${entry.date.replace(/[^a-zA-Z0-9]/g, '')}-${itemIndex}`;

            const card = document.createElement('article');
            card.className = `note-card ${itemTypeClass}`;
            card.id = cardId;
            
            // Generate anchor links target
            const shareLink = entry.link || `https://docs.cloud.google.com/bigquery/docs/release-notes#${entry.date.replace(/[^a-zA-Z0-9-_]/g, '_')}`;

            card.innerHTML = `
                <div class="card-header">
                    <span class="type-badge">
                        ${getCategoryIcon(itemTypeClass)}
                        ${item.type}
                    </span>
                    <div class="card-actions">
                        <button class="action-btn copy-btn" data-link="${shareLink}" title="Copy link to this release note">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
                                <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
                            </svg>
                        </button>
                        <a href="${shareLink}" target="_blank" rel="noopener" class="action-btn" title="Open source page">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                                <polyline points="15 3 21 3 21 9"></polyline>
                                <line x1="10" y1="14" x2="21" y2="3"></line>
                            </svg>
                        </a>
                    </div>
                </div>
                <div class="note-content">
                    ${formatContentLinks(item.content)}
                </div>
            `;
            notesContainer.appendChild(card);
        });

        dateGroup.appendChild(notesContainer);
        container.appendChild(dateGroup);
    });

    // Attach clipboard copy event listeners
    document.querySelectorAll('.copy-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const btnEl = e.currentTarget;
            const link = btnEl.dataset.link;
            navigator.clipboard.writeText(link).then(() => {
                const originalHTML = btnEl.innerHTML;
                // Show success checkmark briefly
                btnEl.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="#00e676" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
                btnEl.style.borderColor = '#00e676';
                setTimeout(() => {
                    btnEl.innerHTML = originalHTML;
                    btnEl.style.borderColor = '';
                }, 1500);
            }).catch(err => {
                console.error('Failed to copy text: ', err);
            });
        });
    });
}

// Format anchor links in content to open in a new tab safely
function formatContentLinks(htmlStr) {
    if (!htmlStr) return '';
    // Replace href="https://docs.cloud.google.com/..." with target="_blank" rel="noopener"
    // Also, if links are relative, prepend google cloud domain
    let formatted = htmlStr.replace(/href="\/bigquery/g, 'href="https://docs.cloud.google.com/bigquery');
    formatted = formatted.replace(/href="https:\/\/docs.cloud.google.com/g, 'target="_blank" rel="noopener" href="https://docs.cloud.google.com');
    return formatted;
}

// State display management utilities
function showLoading() {
    elements.loadingState.style.display = 'block';
    elements.errorState.style.display = 'none';
    elements.emptyState.style.display = 'none';
    elements.notesTimeline.style.display = 'none';
}

function showError(msg) {
    elements.loadingState.style.display = 'none';
    elements.errorState.style.display = 'block';
    elements.errorMessage.textContent = msg;
    elements.emptyState.style.display = 'none';
    elements.notesTimeline.style.display = 'none';
}

function showEmpty() {
    elements.loadingState.style.display = 'none';
    elements.errorState.style.display = 'none';
    elements.emptyState.style.display = 'block';
    elements.notesTimeline.style.display = 'none';
}

function showTimeline() {
    elements.loadingState.style.display = 'none';
    elements.errorState.style.display = 'none';
    elements.emptyState.style.display = 'none';
    elements.notesTimeline.style.display = 'block';
}
