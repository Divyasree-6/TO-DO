class TodoApp {
    constructor() {
        this.cards = JSON.parse(localStorage.getItem('cards')) || [
            { id: 1, name: 'Work Tasks', color: 'yellow', tasks: [] },
            { id: 2, name: 'Personal', color: 'pink', tasks: [] },
            { id: 3, name: 'Home Projects', color: 'green', tasks: [] },
            { id: 4, name: 'Learning Goals', color: 'blue', tasks: [] }
        ];
        this.currentCardId = null;
        this.init();
        this.checkReminders();
        setInterval(() => this.checkReminders(), 60000);
    }

    init() {
        this.render();
        document.getElementById('addCardBtn').onclick = () => this.addCard();
        document.getElementById('closeModal').onclick = () => this.closeModal();
        document.getElementById('modalAddBtn').onclick = () => this.addTaskFromModal();
        document.getElementById('bellIcon').onclick = () => this.toggleReminderPanel();
        window.onclick = (e) => {
            if (e.target.id === 'taskModal') this.closeModal();
        };
    }

    addCard() {
        const colors = ['yellow', 'pink', 'green', 'blue', 'purple', 'orange'];
        const newCard = {
            id: Date.now(),
            name: 'New Card',
            color: colors[Math.floor(Math.random() * colors.length)],
            tasks: []
        };
        this.cards.push(newCard);
        this.save();
        this.render();
    }

    deleteCard(id) {
        if (confirm('Delete this card and all its tasks?')) {
            this.cards = this.cards.filter(c => c.id !== id);
            this.save();
            this.render();
        }
    }

    updateCardName(id, name) {
        const card = this.cards.find(c => c.id === id);
        if (card) {
            card.name = name;
            this.save();
        }
    }

    openTaskModal(cardId) {
        this.currentCardId = cardId;
        document.getElementById('taskModal').classList.add('active');
        document.getElementById('modalTaskInput').focus();
    }

    closeModal() {
        document.getElementById('taskModal').classList.remove('active');
        document.getElementById('modalTaskInput').value = '';
        document.getElementById('modalPriority').value = 'low';
        document.getElementById('modalReminder').value = '';
    }

    addTaskFromModal() {
        const text = document.getElementById('modalTaskInput').value.trim();
        if (!text || !this.currentCardId) return;

        const card = this.cards.find(c => c.id === this.currentCardId);
        if (card) {
            card.tasks.push({
                id: Date.now(),
                text,
                completed: false,
                priority: document.getElementById('modalPriority').value,
                reminder: document.getElementById('modalReminder').value
            });
            this.save();
            this.render();
            this.closeModal();
        }
    }

    toggleTask(cardId, taskId) {
        const card = this.cards.find(c => c.id === cardId);
        if (card) {
            const task = card.tasks.find(t => t.id === taskId);
            if (task) {
                task.completed = !task.completed;
                this.save();
                this.render();
            }
        }
    }

    checkReminders() {
        const now = new Date();
        const upcoming = [];
        
        this.cards.forEach(card => {
            card.tasks.forEach(task => {
                if (task.reminder && !task.completed) {
                    const reminderTime = new Date(task.reminder);
                    const diff = reminderTime - now;
                    
                    if (diff > 0 && diff <= 3600000) {
                        upcoming.push({ ...task, cardName: card.name });
                    }
                    
                    if (diff > 0 && diff <= 60000 && !task.notified) {
                        this.showNotification(task.text, card.name);
                        task.notified = true;
                        this.save();
                    }
                }
            });
        });
        
        this.updateReminderPanel(upcoming);
    }

    showNotification(taskText, cardName) {
        if ('Notification' in window && Notification.permission === 'granted') {
            new Notification('Task Reminder', {
                body: `${taskText} (${cardName})`,
                icon: '🔔'
            });
        } else if ('Notification' in window && Notification.permission !== 'denied') {
            Notification.requestPermission();
        }
        alert(`Reminder: ${taskText} (${cardName})`);
    }

    updateReminderPanel(upcoming) {
        document.getElementById('notificationBadge').textContent = upcoming.length;
        const list = document.getElementById('reminderList');
        
        if (upcoming.length === 0) {
            list.innerHTML = '<p style="color: #7f8c8d;">No upcoming reminders</p>';
        } else {
            list.innerHTML = upcoming.map(task => `
                <div class="reminder-item ${task.priority}">
                    <strong>${this.escape(task.text)}</strong><br>
                    <small>${task.cardName} - ${new Date(task.reminder).toLocaleString()}</small>
                </div>
            `).join('');
        }
    }

    toggleReminderPanel() {
        document.getElementById('reminderPanel').classList.toggle('active');
    }

    save() {
        localStorage.setItem('cards', JSON.stringify(this.cards));
    }

    render() {
        const container = document.getElementById('container');
        container.innerHTML = this.cards.map(card => `
            <div class="sticky-card ${card.color}">
                <div class="card-header">
                    <input type="text" class="card-title" value="${this.escape(card.name)}" 
                        onchange="app.updateCardName(${card.id}, this.value)">
                    <button class="delete-card-btn" onclick="app.deleteCard(${card.id})">&times;</button>
                </div>
                <div class="tasks">
                    ${card.tasks.map(task => `
                        <div class="task-item ${task.completed ? 'completed' : ''}">
                            <input type="checkbox" ${task.completed ? 'checked' : ''} 
                                onchange="app.toggleTask(${card.id}, ${task.id})">
                            <div class="task-content">
                                <div class="task-text">${this.escape(task.text)}</div>
                                <div class="task-meta">
                                    <span class="priority-badge ${task.priority}">${task.priority}</span>
                                    ${task.reminder ? `<span class="reminder-time">⏰ ${new Date(task.reminder).toLocaleString()}</span>` : ''}
                                </div>
                            </div>
                        </div>
                    `).join('')}
                </div>
                <button class="add-task-btn" onclick="app.openTaskModal(${card.id})">+ Add Task</button>
            </div>
        `).join('');
    }

    escape(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

const app = new TodoApp();
if ('Notification' in window) {
    Notification.requestPermission();
}
