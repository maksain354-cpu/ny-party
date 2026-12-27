const Network = {
    client: null,
    roomCode: '',
    myId: '',
    connections: {},
    onDataHost: null,
    onLeaveHost: null,
    onDataClient: null,
    onConnectedClient: null,
    onDisconnectedClient: null,

    generateCode() {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        let code = '';
        for (let i = 0; i < 4; i++) {
            code += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return code;
    },

    loadMqtt() {
        if (typeof mqtt !== 'undefined') return Promise.resolve();
        const urls = [
            ['https:/', 'unpkg.com', 'mqtt@4.3.7', 'dist', 'mqtt.min.js'].join('/'),
            ['https:/', 'cdn.jsdelivr.net', 'npm', 'mqtt@4.3.7', 'dist', 'mqtt.min.js'].join('/'),
            ['https:/', 'https://cloudflare.com', 'ajax', 'libs', 'mqtt', '4.3.7', 'mqtt.min.js'].join('/')
        ];
        return new Promise((resolve, reject) => {
            const tryNext = (idx) => {
                if (idx >= urls.length) return reject(new Error('MQTT load failed'));
                const s = document.createElement('script');
                s.src = urls[idx];
                s.onload = () => resolve();
                s.onerror = () => tryNext(idx + 1);
                document.head.appendChild(s);
            };
            tryNext(0);
        });
    },

    async initHost(preferredCode, onDataReceived, onPlayerLeave) {
        this.roomCode = preferredCode || this.generateCode();
        this.onDataHost = onDataReceived;
        this.onLeaveHost = onPlayerLeave;
        await this.loadMqtt();

        const broker = 'wss://broker.emqx.io:8084/mqtt';
        this.client = mqtt.connect(broker, {
            clientId: 'ny2027_host_' + this.roomCode + '_' + Math.random().toString(16).slice(2, 6),
            clean: true,
            reconnectPeriod: 2000
        });

        this.client.on('connect', () => {
            this.client.subscribe(`ny2027/${this.roomCode}/to_host`);
            if (window.onRoomReady) window.onRoomReady(this.roomCode);
        });

        this.client.on('message', (topic, message) => {
            try {
                const pkt = JSON.parse(message.toString());
                if (!pkt || !pkt.from || !pkt.payload) return;
                this.connections[pkt.from] = true;
                if (pkt.payload.type === 'LEAVE') {
                    delete this.connections[pkt.from];
                    if (this.onLeaveHost) this.onLeaveHost(pkt.from);
                } else if (this.onDataHost) {
                    this.onDataHost(pkt.from, pkt.payload);
                }
            } catch (e) {}
        });
    },
    sendToPlayer(peerId, payload) {
        if (!this.client || !this.client.connected) return;
        this.client.publish(`ny2027/${this.roomCode}/to_player/${peerId}`, JSON.stringify(payload));
    },

    broadcast(payload) {
        if (!this.client || !this.client.connected) return;
        this.client.publish(`ny2027/${this.roomCode}/broadcast`, JSON.stringify(payload));
    },

    async connectToHost(code, onConnected, onDataFromHost, onDisconnected, onError) {
        this.roomCode = code.trim().toUpperCase();
        this.myId = 'p_' + Math.random().toString(36).substring(2, 9);
        this.onConnectedClient = onConnected;
        this.onDataClient = onDataFromHost;
        this.onDisconnectedClient = onDisconnected;

        try {
            await this.loadMqtt();
            const broker = 'wss://broker.emqx.io:8084/mqtt';
            if (this.client) { try { this.client.end(true); } catch (e) {} }

            this.client = mqtt.connect(broker, {
                clientId: 'ny2027_cli_' + this.myId,
                clean: true,
                reconnectPeriod: 2000
            });

            this.client.on('connect', () => {
                this.client.subscribe(`ny2027/${this.roomCode}/to_player/${this.myId}`);
                this.client.subscribe(`ny2027/${this.roomCode}/broadcast`);
                if (this.onConnectedClient) {
                    const cb = this.onConnectedClient;
                    this.onConnectedClient = null;
                    cb();
                }
            });

            this.client.on('message', (topic, message) => {
                try {
                    const data = JSON.parse(message.toString());
                    if (this.onDataClient) this.onDataClient(data);
                } catch (e) {}
            });

            this.client.on('error', (err) => {
                if (onError) onError(err);
            });
        } catch (err) {
            if (onError) onError(err);
            alert('Не удалось подключиться к сети. Проверьте интернет!');
        }
    },

    sendToHost(payload) {
        if (!this.client || !this.client.connected) return;
        const pkt = { from: this.myId, payload: payload };
        this.client.publish(`ny2027/${this.roomCode}/to_host`, JSON.stringify(pkt));
    }
};

window.addEventListener('beforeunload', () => {
    if (Network.myId && Network.client && Network.client.connected) {
        Network.sendToHost({ type: 'LEAVE' });
    }
});
