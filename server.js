const express = require('express');
const { createServer } = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;

// Serve static files
app.use(express.static(path.join(__dirname)));

// Track connected users
const users = new Map();

io.on('connection', (socket) => {
    const userId = socket.id;
    const defaultName = `User${Math.floor(Math.random() * 1000)}`;
    users.set(userId, defaultName);

    // Broadcast user joined
    io.emit('user_joined', {
        username: defaultName,
        userCount: users.size
    });

    // Send current user count to new user
    socket.emit('init', {
        username: defaultName,
        userCount: users.size
    });

    // Handle chat messages
    socket.on('message', (data) => {
        io.emit('message', {
            username: users.get(userId),
            content: data.content,
            timestamp: new Date().toISOString()
        });
    });

    // Handle nickname change
    socket.on('nick_change', (data) => {
        const oldName = users.get(userId);
        const newName = data.username.trim().split(' ')[0].slice(0, 20);
        users.set(userId, newName);
        io.emit('nick_changed', { oldName, newName });
    });

    // Handle /me action
    socket.on('action', (data) => {
        io.emit('action', {
            username: users.get(userId),
            content: data.content
        });
    });

    // Handle disconnect
    socket.on('disconnect', () => {
        const username = users.get(userId);
        users.delete(userId);
        io.emit('user_left', {
            username,
            userCount: users.size
        });
    });
});

server.listen(PORT, () => {
    console.log(`🚀 IRC Chat Server läuft auf http://localhost:${PORT}`);
});
