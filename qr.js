const OfflineQR = {
    libLoaded: false,
    loading: false,

    loadLib() {
        if (this.libLoaded || typeof QRCode !== 'undefined') {
            this.libLoaded = true;
            return Promise.resolve();
        }
        return new Promise((resolve, reject) => {
            const url = ['https:/', 'cdn.jsdelivr.net', 'npm', 'qrcodejs@1.0.0', 'qrcode.min.js'].join('/');
            const s = document.createElement('script');
            s.src = url;
            s.onload = () => { this.libLoaded = true; resolve(); };
            s.onerror = reject;
            document.head.appendChild(s);
        });
    },

    async draw(container, text, size = 160) {
        if (!container) return;
        try {
            await this.loadLib();
            container.innerHTML = '';
            new QRCode(container, {
                text: text,
                width: size,
                height: size,
                colorDark: '#0f172a',
                colorLight: '#ffffff',
                correctLevel: QRCode.CorrectLevel.M
            });
        } catch (e) {
            container.innerHTML = `<div style="color:#0f172a; font-weight:900; font-size:0.85rem; padding:10px;">Откройте:<br>${text}</div>`;
        }
    }
};
