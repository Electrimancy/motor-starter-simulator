export class Multimeter {
    constructor(simulation) {
        this.simulation = simulation;
        this.mode = 'OFF'; // OFF, VAC, OHM
        this.probes = {
            red: { element: null, terminalId: null },
            black: { element: null, terminalId: null }
        };

        this.initUI();
    }

    initUI() {
        // Create Probes
        const storage = document.getElementById('probe-storage');
        this.createProbe('red', storage);
        this.createProbe('black', storage);

        // Dial Interaction
        const dial = document.getElementById('meter-dial');
        dial.addEventListener('click', () => this.rotateDial());

        // Loop for Reading
        setInterval(() => this.updateReading(), 200);
    }

    createProbe(color, container) {
        const probe = document.createElement('div');
        probe.className = `probe ${color}`;
        probe.innerHTML = '<div class="probe-tip"></div>';

        // Initial positioning (Cheat: just static absolute for now inside storage)
        // Ideally we want drag and drop. 
        // For simplicity: Click to pick up, Click to drop on terminal?
        // Or pure Drag. Let's do Drag.

        probe.style.position = 'absolute';

        // Default positions relative to meter
        const meterRect = document.getElementById('multimeter').getBoundingClientRect();
        const offsetX = color === 'black' ? 30 : 150;
        const offsetY = 250; // Inside storage area

        // We will manage position via specific style state
        // For now, let's just append and let the user drag them out
        container.appendChild(probe);

        this.probes[color].element = probe;
        this.makeDraggable(probe, color);
    }

    rotateDial() {
        const dial = document.getElementById('meter-dial');
        let deg = 0;
        if (this.mode === 'OFF') {
            this.mode = 'VAC';
            deg = 90;
        } else if (this.mode === 'VAC') {
            this.mode = 'OHM';
            deg = -90; // Or 270
        } else {
            this.mode = 'OFF';
            deg = 0;
        }
        dial.style.transform = `rotate(${deg}deg)`;
        this.updateReading();
    }

    makeDraggable(el, color) {
        let isDragging = false;

        el.addEventListener('mousedown', (e) => {
            isDragging = true;
            el.style.zIndex = 2000;
            e.preventDefault();
        });

        document.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            el.style.left = (e.clientX - 10) + 'px'; // Center tip X
            el.style.top = (e.clientY + 10) + 'px';  // Offset Y so tip is at cursor

            // Highlight nearby terminals
            this.checkHover(e.clientX, e.clientY);
        });

        document.addEventListener('mouseup', (e) => {
            if (!isDragging) return;
            isDragging = false;
            el.style.zIndex = 1000;

            // Snap to terminal
            const terminal = this.findTerminalAt(e.clientX, e.clientY);
            if (terminal) {
                this.probes[color].terminalId = terminal.dataset.id;

                // Visual Snap
                const rect = terminal.getBoundingClientRect();
                el.style.left = (rect.left + rect.width / 2 - 10) + 'px';
                el.style.top = (rect.top + 20) + 'px'; // Tip touches screw

                // Sound effect? *Beep*
            } else {
                this.probes[color].terminalId = null;
            }
        });
    }

    findTerminalAt(x, y) {
        // Simple radius check against all terminals
        const terminals = document.querySelectorAll('.terminal');
        let closest = null;
        let minDist = 30; // 30px snap radius

        terminals.forEach(t => {
            const rect = t.getBoundingClientRect();
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;
            const dist = Math.sqrt(Math.pow(x - cx, 2) + Math.pow(y - cy, 2));

            if (dist < minDist) {
                minDist = dist;
                closest = t;
            }
        });
        return closest;
    }

    checkHover(x, y) {
        // Optional: Glow effect on standard terminals
    }

    updateReading() {
        const display = document.getElementById('meter-display');

        if (this.mode === 'OFF') {
            display.textContent = '';
            return;
        }

        const t1 = this.probes.red.terminalId;
        const t2 = this.probes.black.terminalId;

        // Continuity / Resistance
        if (this.mode === 'OHM') {
            if (!t1 || !t2) {
                display.textContent = 'OL';
                return;
            }
            if (t1 === t2) {
                display.textContent = '0.0 Ω';
                return;
            }

            // Check connectivity via Simulation Adjacency
            // We need access to the graph. 
            // Ideally Simulation exposes a "checkContinuity(id1, id2)" method.
            const isConnected = this.simulation.checkContinuity(t1, t2);
            display.textContent = isConnected ? '0.2 Ω' : 'OL';
        }

        // Voltage
        if (this.mode === 'VAC') {
            if (!t1 || !t2) {
                display.textContent = '0.0 V';
                return;
            }

            // Calculate Potential Difference
            // This requires knowing the "Phase" of each terminal.
            // We can ask the simulation: "What is the potential at Terminal X?"
            const v1 = this.simulation.getVoltage(t1);
            const v2 = this.simulation.getVoltage(t2);

            if (v1 && v2) {
                // Logic: 
                // If Diff Phases (L1 vs L2) -> 208V
                // If Same Phase (L1 vs L1) -> 0V
                // If one is Neutral/Ground? (Not impl yet)

                if (v1.phase !== v2.phase) {
                    display.textContent = '208 V';
                } else {
                    display.textContent = '0.0 V';
                }
            } else {
                display.textContent = '0.0 V';
            }
        }
    }
}
