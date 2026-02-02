// IRC Chat - Multi-User Real-Time
const socket = io();

const messagesContainer = document.getElementById('messages');
const chatForm = document.getElementById('chatForm');
const messageInput = document.getElementById('messageInput');
const userCountEl = document.getElementById('userCount');

let username = 'User';

// Format time as HH:MM
function formatTime(date) {
    return new Date(date).toLocaleTimeString('de-DE', {
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Add a message to the chat
function addMessage(user, content, timestamp, isSystem = false) {
    const messageEl = document.createElement('div');

    if (isSystem) {
        messageEl.className = 'system-message';
        messageEl.textContent = `*** ${content} ***`;
    } else {
        messageEl.className = 'message';
        messageEl.innerHTML = `
      <span class="message-timestamp">[${formatTime(timestamp || new Date())}]</span>
      <span class="message-username">${escapeHtml(user)}</span>
      <span class="message-content">${escapeHtml(content)}</span>
    `;
    }

    messagesContainer.appendChild(messageEl);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

// Update user count display
function updateUserCount(count) {
    userCountEl.textContent = `${count} User${count !== 1 ? 's' : ''}`;
}

// Handle local commands
function handleCommand(input) {
    const parts = input.slice(1).split(' ');
    const command = parts[0].toLowerCase();
    const args = parts.slice(1).join(' ');

    switch (command) {
        case 'nick':
            if (args.trim()) {
                socket.emit('nick_change', { username: args });
            } else {
                addMessage(null, 'Verwendung: /nick <neuer_name>', null, true);
            }
            break;
        case 'clear':
            messagesContainer.innerHTML = '';
            addMessage(null, 'Chat geleert (nur lokal)', null, true);
            break;
        case 'help':
            addMessage(null, 'Befehle: /nick <name>, /clear, /help, /me <aktion>', null, true);
            break;
        case 'me':
            if (args.trim()) {
                socket.emit('action', { content: args });
            }
            break;
        default:
            addMessage(null, `Unbekannter Befehl: /${command}`, null, true);
    }
}

// Form submit handler
chatForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const content = messageInput.value.trim();
    if (!content) return;

    if (content.startsWith('/')) {
        handleCommand(content);
    } else {
        socket.emit('message', { content });
    }

    messageInput.value = '';
});

// Socket.io event handlers
socket.on('init', (data) => {
    messagesContainer.innerHTML = '';
    username = data.username;
    updateUserCount(data.userCount);
    addMessage(null, `Willkommen im Chat! Du bist ${username}`, null, true);
    addMessage(null, 'Tippe /help für Befehle', null, true);
});

socket.on('message', (data) => {
    addMessage(data.username, data.content, data.timestamp);
});

socket.on('user_joined', (data) => {
    addMessage(null, `${data.username} hat den Chat betreten`, null, true);
    updateUserCount(data.userCount);
});

socket.on('user_left', (data) => {
    addMessage(null, `${data.username} hat den Chat verlassen`, null, true);
    updateUserCount(data.userCount);
});

socket.on('nick_changed', (data) => {
    if (data.oldName === username) {
        username = data.newName;
    }
    addMessage(null, `${data.oldName} ist jetzt bekannt als ${data.newName}`, null, true);
});

socket.on('action', (data) => {
    addMessage(null, `* ${data.username} ${data.content}`, null, true);
});

socket.on('disconnect', () => {
    addMessage(null, 'Verbindung zum Server verloren...', null, true);
});

socket.on('connect', () => {
    if (messagesContainer.children.length > 1) {
        addMessage(null, 'Wieder verbunden!', null, true);
    }
});
