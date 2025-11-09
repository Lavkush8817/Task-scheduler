// Application State
const state = {
    currentUser: null,
    tasks: [],
    currentView: 'list',
    currentDate: new Date(),
    editingTask: null,
    selectedDate: null
};

// Initialize the application
function init() {
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
        state.currentUser = JSON.parse(savedUser);
        showDashboard();
        loadTasks();
    }
    setupEventListeners();
}

// Set up all event listeners
function setupEventListeners() {
    document.getElementById('login-tab').addEventListener('click', () => switchAuthTab('login'));
    document.getElementById('register-tab').addEventListener('click', () => switchAuthTab('register'));
    document.getElementById('login-btn').addEventListener('click', handleLogin);
    document.getElementById('register-btn').addEventListener('click', handleRegister);
    
    document.querySelectorAll('.nav-tab').forEach(tab => {
        tab.addEventListener('click', (e) => switchView(e.target.getAttribute('data-view')));
    });
    
    document.getElementById('logout-btn').addEventListener('click', handleLogout);
    document.getElementById('add-task-btn').addEventListener('click', () => openTaskModal());
    document.getElementById('close-modal').addEventListener('click', closeTaskModal);
    document.getElementById('cancel-task').addEventListener('click', closeTaskModal);
    document.getElementById('task-form').addEventListener('submit', saveTask);
    document.getElementById('export-btn').addEventListener('click', exportToCSV);
    
    document.getElementById('prev-month').addEventListener('click', () => navigateMonth(-1));
    document.getElementById('next-month').addEventListener('click', () => navigateMonth(1));
    document.getElementById('today-btn').addEventListener('click', goToToday);
    
    document.getElementById('status-filter').addEventListener('change', filterTasks);
    document.getElementById('priority-filter').addEventListener('change', filterTasks);
    document.getElementById('category-filter').addEventListener('change', filterTasks);
}

// Authentication functions
function switchAuthTab(tab) {
    const loginTab = document.getElementById('login-tab');
    const registerTab = document.getElementById('register-tab');
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    
    if (tab === 'login') {
        loginTab.classList.add('active');
        registerTab.classList.remove('active');
        loginForm.style.display = 'block';
        registerForm.style.display = 'none';
    } else {
        registerTab.classList.add('active');
        loginTab.classList.remove('active');
        loginForm.style.display = 'none';
        registerForm.style.display = 'block';
    }
    hideAuthAlert();
}

function showAuthAlert(message, type = 'error') {
    const authAlert = document.getElementById('auth-alert');
    authAlert.textContent = message;
    authAlert.className = `alert alert-${type}`;
    authAlert.style.display = 'block';
}

function hideAuthAlert() {
    document.getElementById('auth-alert').style.display = 'none';
}

function handleLogin() {
    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value;

    if (!username || !password) {
        showAuthAlert('Please enter both username and password');
        return;
    }

    const users = JSON.parse(localStorage.getItem('users') || '[]');
    const user = users.find(u => u.username === username && u.password === password);

    if (user) {
        state.currentUser = { id: user.id, username: user.username, email: user.email };
        localStorage.setItem('currentUser', JSON.stringify(state.currentUser));
        showDashboard();
        loadTasks();
    } else {
        showAuthAlert('Invalid username or password');
    }
}

function handleRegister() {
    const username = document.getElementById('register-username').value.trim();
    const email = document.getElementById('register-email').value.trim();
    const password = document.getElementById('register-password').value;

    if (!username || !password) {
        showAuthAlert('Please enter both username and password');
        return;
    }

    const users = JSON.parse(localStorage.getItem('users') || '[]');
    
    if (users.find(u => u.username === username)) {
        showAuthAlert('Username already exists');
        return;
    }

    const newUser = {
        id: Date.now().toString(),
        username,
        email,
        password
    };

    users.push(newUser);
    localStorage.setItem('users', JSON.stringify(users));

    state.currentUser = { id: newUser.id, username: newUser.username, email: newUser.email };
    localStorage.setItem('currentUser', JSON.stringify(state.currentUser));
    
    showAuthAlert('Registration successful!', 'success');
    setTimeout(() => {
        showDashboard();
        loadTasks();
    }, 1000);
}

function handleLogout() {
    state.currentUser = null;
    state.tasks = [];
    localStorage.removeItem('currentUser');
    showAuth();
}

function showAuth() {
    document.getElementById('auth-container').style.display = 'flex';
    document.getElementById('dashboard').style.display = 'none';
    document.getElementById('login-username').value = '';
    document.getElementById('login-password').value = '';
    document.getElementById('register-username').value = '';
    document.getElementById('register-email').value = '';
    document.getElementById('register-password').value = '';
    hideAuthAlert();
}

function showDashboard() {
    document.getElementById('auth-container').style.display = 'none';
    document.getElementById('dashboard').style.display = 'block';
    document.getElementById('welcome-user').textContent = `Welcome, ${state.currentUser.username}`;
}

// Task management functions
function loadTasks() {
    const allTasks = JSON.parse(localStorage.getItem('tasks') || '[]');
    state.tasks = allTasks.filter(task => task.userId === state.currentUser.id);
    renderTasks();
    if (state.currentView === 'calendar') {
        renderCalendar();
    }
}

function saveTask(e) {
    e.preventDefault();

    const title = document.getElementById('task-title').value.trim();
    const description = document.getElementById('task-description').value.trim();
    const dueDate = document.getElementById('task-due-date').value;
    const priority = document.getElementById('task-priority').value;
    const status = document.getElementById('task-status').value;
    const category = document.getElementById('task-category').value;

    if (!title) {
        alert('Please enter a task title');
        return;
    }

    if (state.editingTask) {
        const taskIndex = state.tasks.findIndex(t => t.id === state.editingTask.id);
        if (taskIndex !== -1) {
            state.tasks[taskIndex] = {
                ...state.tasks[taskIndex],
                title,
                description,
                dueDate,
                priority,
                status,
                category,
                updatedAt: new Date().toISOString()
            };
        }
    } else {
        const newTask = {
            id: Date.now().toString(),
            userId: state.currentUser.id,
            title,
            description,
            dueDate,
            priority,
            status,
            category,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        state.tasks.push(newTask);
    }

    const allTasks = JSON.parse(localStorage.getItem('tasks') || '[]');
    const otherTasks = allTasks.filter(task => task.userId !== state.currentUser.id);
    localStorage.setItem('tasks', JSON.stringify([...otherTasks, ...state.tasks]));

    closeTaskModal();
    renderTasks();
    renderCalendar();
}

function openTaskModal(task = null) {
    state.editingTask = task;
    const modalTitle = document.getElementById('modal-title');
    
    if (task) {
        modalTitle.textContent = 'Edit Task';
        document.getElementById('task-title').value = task.title;
        document.getElementById('task-description').value = task.description || '';
        document.getElementById('task-due-date').value = task.dueDate || '';
        document.getElementById('task-priority').value = task.priority;
        document.getElementById('task-status').value = task.status;
        document.getElementById('task-category').value = task.category;
    } else {
        modalTitle.textContent = 'Add New Task';
        document.getElementById('task-title').value = '';
        document.getElementById('task-description').value = '';
        document.getElementById('task-due-date').value = '';
        document.getElementById('task-priority').value = 'medium';
        document.getElementById('task-status').value = 'pending';
        document.getElementById('task-category').value = 'personal';
    }
    
    document.getElementById('task-modal').style.display = 'flex';
}

function closeTaskModal() {
    document.getElementById('task-modal').style.display = 'none';
    state.editingTask = null;
}

function deleteTask(taskId) {
    if (confirm('Are you sure you want to delete this task?')) {
        state.tasks = state.tasks.filter(task => task.id !== taskId);
        
        const allTasks = JSON.parse(localStorage.getItem('tasks') || '[]');
        const updatedTasks = allTasks.filter(task => task.id !== taskId);
        localStorage.setItem('tasks', JSON.stringify(updatedTasks));
        
        renderTasks();
        renderCalendar();
    }
}

function toggleTaskStatus(taskId) {
    const task = state.tasks.find(t => t.id === taskId);
    if (task) {
        task.status = task.status === 'completed' ? 'pending' : 'completed';
        task.updatedAt = new Date().toISOString();
        
        const allTasks = JSON.parse(localStorage.getItem('tasks') || '[]');
        const taskIndex = allTasks.findIndex(t => t.id === taskId);
        if (taskIndex !== -1) {
            allTasks[taskIndex] = task;
            localStorage.setItem('tasks', JSON.stringify(allTasks));
        }
        
        renderTasks();
        renderCalendar();
    }
}

function filterTasks() {
    renderTasks();
}

function renderTasks() {
    const statusFilter = document.getElementById('status-filter').value;
    const priorityFilter = document.getElementById('priority-filter').value;
    const categoryFilter = document.getElementById('category-filter').value;
    
    let filteredTasks = state.tasks;
    
    if (statusFilter) {
        filteredTasks = filteredTasks.filter(task => task.status === statusFilter);
    }
    
    if (priorityFilter) {
        filteredTasks = filteredTasks.filter(task => task.priority === priorityFilter);
    }
    
    if (categoryFilter) {
        filteredTasks = filteredTasks.filter(task => task.category === categoryFilter);
    }
    
    const tasksContainer = document.getElementById('tasks-container');
    
    if (filteredTasks.length === 0) {
        tasksContainer.innerHTML = `
            <div class="empty-state">
                <h3>No tasks found</h3>
                <p>Create your first task to get started!</p>
            </div>
        `;
        return;
    }
    
    tasksContainer.innerHTML = filteredTasks.map(task => `
        <div class="task-card ${task.priority}-priority">
            <div class="task-header">
                <div>
                    <h3 class="task-title">${escapeHtml(task.title)}</h3>
                    <div class="task-meta">
                        <span class="task-meta-item">
                            📅 ${task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'No due date'}
                        </span>
                    </div>
                </div>
                <div>
                    <span class="badge badge-priority badge-${task.priority}">${task.priority}</span>
                </div>
            </div>
            ${task.description ? `<p class="task-description">${escapeHtml(task.description)}</p>` : ''}
            <div class="task-meta">
                <span class="badge badge-status ${task.status === 'completed' ? 'badge-completed' : ''}">
                    ${task.status}
                </span>
                <span class="badge badge-category">
                    ${task.category}
                </span>
            </div>
            <div class="task-actions">
                <button class="btn btn-sm ${task.status === 'completed' ? 'btn-warning' : 'btn-success'}" 
                        onclick="toggleTaskStatus('${task.id}')">
                    ${task.status === 'completed' ? 'Mark Pending' : 'Mark Complete'}
                </button>
                <button class="btn btn-sm" onclick='openTaskModal(${JSON.stringify(task)})'>
                    Edit
                </button>
                <button class="btn btn-sm btn-danger" onclick="deleteTask('${task.id}')">
                    Delete
                </button>
            </div>
        </div>
    `).join('');
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// View switching
function switchView(view) {
    state.currentView = view;
    
    document.querySelectorAll('.nav-tab').forEach(tab => {
        tab.classList.toggle('active', tab.getAttribute('data-view') === view);
    });
    
    document.getElementById('list-view').style.display = view === 'list' ? 'block' : 'none';
    document.getElementById('calendar-view').style.display = view === 'calendar' ? 'block' : 'none';
    
    if (view === 'calendar') {
        renderCalendar();
    }
}

// Calendar functions
function navigateMonth(direction) {
    state.currentDate = new Date(state.currentDate.getFullYear(), state.currentDate.getMonth() + direction, 1);
    renderCalendar();
}

function goToToday() {
    state.currentDate = new Date();
    renderCalendar();
}

function renderCalendar() {
    const year = state.currentDate.getFullYear();
    const month = state.currentDate.getMonth();
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    
    document.getElementById('current-month').textContent = `${monthNames[month]} ${year}`;
    
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();
    
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    
    let calendarHTML = '<div class="calendar-grid">';
    
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    dayNames.forEach(day => {
        calendarHTML += `<div class="calendar-day-header">${day}</div>`;
    });
    
    for (let i = startingDayOfWeek - 1; i >= 0; i--) {
        const day = prevMonthLastDay - i;
        calendarHTML += `<div class="calendar-day other-month"><div class="day-number">${day}</div></div>`;
    }
    
    const today = new Date();
    const isCurrentMonth = today.getMonth() === month && today.getFullYear() === year;
    
    for (let day = 1; day <= daysInMonth; day++) {
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const dayTasks = state.tasks.filter(task => task.dueDate === dateStr);
        const isToday = isCurrentMonth && today.getDate() === day;
        
        calendarHTML += `
            <div class="calendar-day ${isToday ? 'today' : ''}" onclick="showDateTasks('${dateStr}')">
                <div class="day-number">${day}</div>
                <div class="day-tasks">
                    ${dayTasks.slice(0, 3).map(task => 
                        `<div class="task-indicator ${task.priority}">${escapeHtml(task.title)}</div>`
                    ).join('')}
                    ${dayTasks.length > 3 ? `<div class="more-tasks">+${dayTasks.length - 3} more</div>` : ''}
                </div>
            </div>
        `;
    }
    
    const remainingDays = 42 - (startingDayOfWeek + daysInMonth);
    for (let day = 1; day <= remainingDays; day++) {
        calendarHTML += `<div class="calendar-day other-month"><div class="day-number">${day}</div></div>`;
    }
    
    calendarHTML += '</div>';
    document.getElementById('calendar-container').innerHTML = calendarHTML;
}

function showDateTasks(dateStr) {
    const dayTasks = state.tasks.filter(task => task.dueDate === dateStr);
    const selectedDateTasks = document.getElementById('selected-date-tasks');
    const selectedDateTitle = document.getElementById('selected-date-title');
    const dateTasksList = document.getElementById('date-tasks-list');
    
    if (dayTasks.length === 0) {
        selectedDateTasks.style.display = 'none';
        return;
    }
    
    const date = new Date(dateStr + 'T00:00:00');
    selectedDateTitle.textContent = `Tasks for ${date.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}`;
    
    dateTasksList.innerHTML = dayTasks.map(task => `
        <div class="date-task-item">
            <div>
                <strong>${escapeHtml(task.title)}</strong>
                <span class="badge badge-${task.priority}">${task.priority}</span>
                <span class="badge badge-status ${task.status === 'completed' ? 'badge-completed' : ''}">${task.status}</span>
            </div>
            <div>
                <button class="btn btn-sm" onclick='openTaskModal(${JSON.stringify(task)})'>Edit</button>
            </div>
        </div>
    `).join('');
    
    selectedDateTasks.style.display = 'block';
}

// Export to CSV
function exportToCSV() {
    if (state.tasks.length === 0) {
        alert('No tasks to export');
        return;
    }
    
    const headers = ['Title', 'Description', 'Due Date', 'Priority', 'Status', 'Category', 'Created At'];
    const rows = state.tasks.map(task => [
        task.title,
        task.description || '',
        task.dueDate || '',
        task.priority,
        task.status,
        task.category,
        new Date(task.createdAt).toLocaleString()
    ]);
    
    let csvContent = headers.join(',') + '\n';
    rows.forEach(row => {
        csvContent += row.map(cell => `"${cell}"`).join(',') + '\n';
    });
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tasks_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', init);
