// ===========================
// Task Manager Application
// ===========================

class TaskManager {
    constructor() {
        this.tasks = this.loadTasks();
        this.currentFilter = 'all';
        this.initializeElements();
        this.attachEventListeners();
        this.renderTasks();
        this.updateStats();
    }

    // ===========================
    // Initialize Elements
    // ===========================

    initializeElements() {
        // Form elements
        this.taskForm = document.getElementById('taskForm');
        this.taskInput = document.getElementById('taskInput');
        this.errorMessage = document.getElementById('errorMessage');

        // List elements
        this.tasksList = document.getElementById('tasksList');
        this.emptyState = document.getElementById('emptyState');

        // Stats elements
        this.totalCount = document.getElementById('totalCount');
        this.completedCount = document.getElementById('completedCount');
        this.remainingCount = document.getElementById('remainingCount');

        // Button elements
        this.filterButtons = document.querySelectorAll('.filter-btn');
        this.clearCompletedBtn = document.getElementById('clearCompleted');
    }

    // ===========================
    // Event Listeners
    // ===========================

    attachEventListeners() {
        // Form submission
        this.taskForm.addEventListener('submit', (e) => this.handleAddTask(e));

        // Filter buttons
        this.filterButtons.forEach((btn) => {
            btn.addEventListener('click', (e) => this.handleFilter(e));
        });

        // Clear completed button
        this.clearCompletedBtn.addEventListener('click', () => this.handleClearCompleted());

        // Input validation
        this.taskInput.addEventListener('input', () => this.clearError());
    }

    // ===========================
    // Task Management
    // ===========================

    handleAddTask(e) {
        e.preventDefault();

        const taskText = this.taskInput.value.trim();

        // Validation
        if (!taskText) {
            this.showError('Please enter a task');
            return;
        }

        if (taskText.length > 500) {
            this.showError('Task must be 500 characters or less');
            return;
        }

        // Check for duplicates (case-insensitive)
        if (this.tasks.some((task) => task.text.toLowerCase() === taskText.toLowerCase())) {
            this.showError('This task already exists');
            return;
        }

        // Create new task
        const newTask = {
            id: Date.now(),
            text: taskText,
            completed: false,
            createdAt: new Date().toISOString(),
        };

        this.tasks.unshift(newTask);
        this.saveTasks();
        this.renderTasks();
        this.updateStats();
        this.taskInput.value = '';
        this.clearError();
        this.taskInput.focus();
    }

    deleteTask(id) {
        this.tasks = this.tasks.filter((task) => task.id !== id);
        this.saveTasks();
        this.renderTasks();
        this.updateStats();
    }

    toggleTask(id) {
        const task = this.tasks.find((t) => t.id === id);
        if (task) {
            task.completed = !task.completed;
            this.saveTasks();
            this.renderTasks();
            this.updateStats();
        }
    }

    // ===========================
    // Filtering
    // ===========================

    handleFilter(e) {
        const filterValue = e.target.dataset.filter;
        this.currentFilter = filterValue;

        // Update button states
        this.filterButtons.forEach((btn) => {
            const isActive = btn.dataset.filter === filterValue;
            btn.classList.toggle('active', isActive);
            btn.setAttribute('aria-pressed', isActive);
        });

        this.renderTasks();
    }

    getFilteredTasks() {
        switch (this.currentFilter) {
            case 'completed':
                return this.tasks.filter((task) => task.completed);
            case 'active':
                return this.tasks.filter((task) => !task.completed);
            default:
                return this.tasks;
        }
    }

    // ===========================
    // Rendering
    // ===========================

    renderTasks() {
        const filteredTasks = this.getFilteredTasks();
        this.tasksList.innerHTML = '';

        if (filteredTasks.length === 0) {
            this.emptyState.classList.add('show');
            return;
        }

        this.emptyState.classList.remove('show');

        filteredTasks.forEach((task) => {
            const taskElement = this.createTaskElement(task);
            this.tasksList.appendChild(taskElement);
        });

        // Announce to screen readers
        this.announceToScreenReader(`${filteredTasks.length} task${filteredTasks.length !== 1 ? 's' : ''} displayed`);
    }

    createTaskElement(task) {
        const li = document.createElement('li');
        li.className = `task-item ${task.completed ? 'completed' : ''}`;
        li.setAttribute('role', 'listitem');
        li.dataset.taskId = task.id;

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.className = 'task-checkbox';
        checkbox.checked = task.completed;
        checkbox.setAttribute('aria-label', `Mark "${task.text}" as ${task.completed ? 'incomplete' : 'complete'}`);
        checkbox.addEventListener('change', () => {
            this.toggleTask(task.id);
        });

        const textSpan = document.createElement('span');
        textSpan.className = 'task-text';
        textSpan.textContent = task.text;

        const actionsDiv = document.createElement('div');
        actionsDiv.className = 'task-actions';

        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'task-delete-btn';
        deleteBtn.setAttribute('aria-label', `Delete task: "${task.text}"`);
        deleteBtn.innerHTML = '×';
        deleteBtn.addEventListener('click', () => {
            li.classList.add('removing');
            setTimeout(() => {
                this.deleteTask(task.id);
            }, 300);
        });

        actionsDiv.appendChild(deleteBtn);

        li.appendChild(checkbox);
        li.appendChild(textSpan);
        li.appendChild(actionsDiv);

        return li;
    }

    // ===========================
    // Statistics
    // ===========================

    updateStats() {
        const total = this.tasks.length;
        const completed = this.tasks.filter((task) => task.completed).length;
        const remaining = total - completed;

        this.totalCount.textContent = total;
        this.completedCount.textContent = completed;
        this.remainingCount.textContent = remaining;

        // Update clear button state
        this.clearCompletedBtn.disabled = completed === 0;
    }

    // ===========================
    // Clear Completed
    // ===========================

    handleClearCompleted() {
        const completedCount = this.tasks.filter((task) => task.completed).length;

        if (completedCount === 0) {
            return;
        }

        if (confirm(`Are you sure you want to delete ${completedCount} completed task${completedCount !== 1 ? 's' : ''}?`)) {
            this.tasks = this.tasks.filter((task) => !task.completed);
            this.saveTasks();
            this.renderTasks();
            this.updateStats();
            this.announceToScreenReader(`${completedCount} completed task${completedCount !== 1 ? 's were' : ' was'} deleted`);
        }
    }

    // ===========================
    // Storage
    // ===========================

    saveTasks() {
        try {
            localStorage.setItem('tasks', JSON.stringify(this.tasks));
        } catch (error) {
            console.error('Error saving tasks:', error);
            this.showError('Failed to save tasks');
        }
    }

    loadTasks() {
        try {
            const stored = localStorage.getItem('tasks');
            return stored ? JSON.parse(stored) : [];
        } catch (error) {
            console.error('Error loading tasks:', error);
            return [];
        }
    }

    // ===========================
    // UI Feedback
    // ===========================

    showError(message) {
        this.errorMessage.textContent = message;
        this.errorMessage.setAttribute('role', 'alert');
    }

    clearError() {
        this.errorMessage.textContent = '';
    }

    announceToScreenReader(message) {
        // Create a temporary div for screen reader announcement
        const announcement = document.createElement('div');
        announcement.setAttribute('role', 'status');
        announcement.setAttribute('aria-live', 'polite');
        announcement.className = 'sr-only';
        announcement.textContent = message;
        document.body.appendChild(announcement);

        // Remove after announcement
        setTimeout(() => {
            document.body.removeChild(announcement);
        }, 1000);
    }
}

// ===========================
// Initialize Application
// ===========================

// Wait for DOM to be fully loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        new TaskManager();
    });
} else {
    new TaskManager();
}
