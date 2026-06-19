const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = 3000;
let documentText = '';
const collaborators = {};

// Serve static files
app.use(express.static('public'));

// Socket.IO server setup
io.on('connection', (socket) => {
    console.log('A user connected:', socket.id);

    // Send the current document state to the user
    socket.emit('update-document', { text: documentText });

    // Notify other users about the new collaborator
    socket.on('join-collaboration', (data) => {
        collaborators[socket.id] = data.user || socket.id;
        documentText = data.document || documentText;

        // Broadcast the new collaborator to others
        socket.broadcast.emit('collaborator-joined', { user: collaborators[socket.id] });
    });

    // Handle document updates from clients
    socket.on('update-document', (data) => {
        documentText = data.text;

        // Broadcast the updated document to all other clients
        socket.broadcast.emit('update-document', { text: documentText });
    });

    // Handle collaborator disconnection
    socket.on('disconnect', () => {
        const user = collaborators[socket.id];
        delete collaborators[socket.id];
        socket.broadcast.emit('collaborator-left', { user });
        console.log('A user disconnected:', socket.id);
    });
});

// Start the server
server.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
