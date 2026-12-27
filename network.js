const Network = {
    peer: null,
    connections: {}, // Для хоста (ТВ): { playerId: conn }
    hostConn: null,  // Для игрока (Телефон)
    roomCode: '',

    // Генерация 4-значного кода комнаты (латиница без путаницы)
    generateCode() {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        let code = '';
        for (let i = 0; i < 4; i++) {
            code += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return code;
    },

    // Запуск Хоста (ТВ)
    initHost(preferredCode, onDataReceived, onPlayerLeave) {
        this.roomCode = preferredCode || this.generateCode();
        const peerId = 'ny2027-game-' + this.roomCode;
        
        this.peer = new Peer(peerId);

        this.peer.on('open', () => {
            console.log('Комната создана:', this.roomCode);
            if (window.onRoomReady) window.onRoomReady(this.roomCode);
        });

        this.peer.on('connection', (conn) => {
            conn.on('open', () => {
                this.connections[conn.peer] = conn;
            });

            conn.on('data', (data) => {
                onDataReceived(conn.peer, data);
            });

            conn.on('close', () => {
                delete this.connections[conn.peer];
                onPlayerLeave(conn.peer);
            });
        });

        this.peer.on('error', (err) => {
            console.error('Ошибка сети хоста:', err);
            if (err.type === 'unavailable-id') {
                this.initHost(this.generateCode(), onDataReceived, onPlayerLeave);
            } else {
                alert('Ошибка подключения к сети. Обновите страницу.');
            }
        });
    },


    // Отправка сообщения конкретному игроку
    sendToPlayer(peerId, payload) {
        if (this.connections[peerId] && this.connections[peerId].open) {
            this.connections[peerId].send(payload);
        }
    },

    // Отправка сообщения всем игрокам сразу
    broadcast(payload) {
        Object.values(this.connections).forEach(conn => {
            if (conn.open) conn.send(payload);
        });
    },

    // Подключение Игрока (Телефон)
    connectToHost(code, onConnected, onDataFromHost, onDisconnected, onError) {
        const cleanCode = code.trim().toUpperCase();
        const hostId = 'ny2027-game-' + cleanCode;

        if (this.peer) {
            try { this.peer.destroy(); } catch (e) {}
        }
        this.peer = new Peer();

        this.peer.on('open', () => {
            this.hostConn = this.peer.connect(hostId, { reliable: true });

            this.hostConn.on('open', () => {
                onConnected();
            });

            this.hostConn.on('data', (data) => {
                onDataFromHost(data);
            });

            this.hostConn.on('close', () => {
                onDisconnected();
            });
        });

        this.peer.on('error', (err) => {
            console.error('Ошибка подключения игрока:', err);
            if (onError) onError(err);
            alert('Не удалось найти комнату ' + cleanCode + '. Проверьте код!');
        });
    },

    // Отправка данных с телефона на ТВ
    sendToHost(payload) {
        if (this.hostConn && this.hostConn.open) {
            this.hostConn.send(payload);
        }
    }
};
