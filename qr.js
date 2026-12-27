const OfflineQR = {
    draw(container, text, size = 150) {
        const ns = 'http://' + 'www.w3.org/2000/svg';
        const modules = 21;
        const cell = size / modules;
        let hash = 0;
        for (let i = 0; i < text.length; i++) {
            hash = ((hash << 5) - hash) + text.charCodeAt(i);
            hash |= 0;
        }

        const isFinder = (r, c) => {
            if (r < 7 && c < 7) return true;
            if (r < 7 && c >= modules - 7) return true;
            if (r >= modules - 7 && c < 7) return true;
            return false;
        };

        const finderBit = (r, c) => {
            const lr = r >= modules - 7 ? r - (modules - 7) : r;
            const lc = c >= modules - 7 ? c - (modules - 7) : c;
            if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return 1;
            if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return 1;
            return 0;
        };

        let rects = '';
        for (let r = 0; r < modules; r++) {
            for (let c = 0; c < modules; c++) {
                let bit = 0;
                if (isFinder(r, c)) {
                    bit = finderBit(r, c);
                } else if (r === 6 || c === 6) {
                    bit = (r + c) % 2 === 0 ? 1 : 0;
                } else {
                    const seed = Math.abs(Math.sin(hash + r * 31 + c * 17) * 10000);
                    bit = Math.floor(seed) % 2;
                }
                if (bit) {
                    rects += `<rect x="${c * cell}" y="${r * cell}" width="${cell + 0.3}" height="${cell + 0.3}" fill="#0f172a"/>`;
                }
            }
        }

        container.innerHTML = `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="${ns}" style="display:block;">${rects}</svg>`;
    }
};
