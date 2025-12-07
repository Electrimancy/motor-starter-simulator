class Component {
    constructor(id, label) {
        this.id = id;
        this.label = label;
        this.terminals = {};
        this.element = this.render();
    }

    render() {
        const div = document.createElement('div');
        div.id = this.id;
        div.className = 'component';

        const header = document.createElement('div');
        header.className = 'component-header';
        header.innerHTML = `<span>${this.label}</span><div class="screw"></div><div class="screw"></div>`;
        div.appendChild(header);

        const content = this.renderContent();
        if (content) div.appendChild(content);

        return div;
    }

    renderContent() {
        return null; // Override
    }

    createTerminal(name, type) {
        const tpl = document.getElementById('terminal-template');
        const clone = tpl.content.cloneNode(true);
        const el = clone.querySelector('.terminal');
        el.dataset.id = `${this.id}-${name}`;
        el.dataset.component = this.id;
        el.querySelector('.label').textContent = name;

        // Store reference
        this.terminals[name] = el;
        return el;
    }
}

class PowerSupply extends Component {
    renderContent() {
        const container = document.createElement('div');
        container.style.display = 'flex';
        container.style.flexDirection = 'column';
        container.style.height = '100%';
        container.style.justifyContent = 'center';
        container.style.alignItems = 'center';

        const label = document.createElement('div');
        label.textContent = "208V 3Φ SOURCE";
        label.style.fontFamily = "monospace";
        label.style.marginBottom = "20px";
        label.style.color = "#bdc3c7";
        container.appendChild(label);

        const strip = document.createElement('div');
        strip.className = 'terminal-strip';
        strip.style.width = '100%';

        ['L1', 'L2', 'L3'].forEach(t => {
            strip.appendChild(this.createTerminal(t));
        });

        container.appendChild(strip);
        return container;
    }
}

class MotorStarter extends Component {
    constructor(id, label) {
        super(id, label);
        this.state = { closed: false };
        this.faults = {
            coil: 'GOOD',      // GOOD, OPEN
            overload: 'NORMAL' // NORMAL, TRIPPED
        };
    }

    renderContent() {
        const container = document.createElement('div');
        container.style.display = 'flex';
        container.style.flexDirection = 'column';
        container.style.justifyContent = 'space-between';
        container.style.height = '100%';

        // Line Side
        const lineStrip = document.createElement('div');
        lineStrip.className = 'terminal-strip';
        ['L1', 'L2', 'L3'].forEach(t => lineStrip.appendChild(this.createTerminal(t)));

        // Coil & Aux
        const controlStrip = document.createElement('div');
        controlStrip.className = 'terminal-strip';
        controlStrip.style.marginTop = '20px';
        controlStrip.style.marginBottom = '20px';
        ['A1', 'A2', '13', '14'].forEach(t => controlStrip.appendChild(this.createTerminal(t))); // A1/A2 Coil, 13/14 NO Aux

        // Load Side (T1, T2, T3)
        const loadStrip = document.createElement('div');
        loadStrip.className = 'terminal-strip';
        ['T1', 'T2', 'T3'].forEach(t => loadStrip.appendChild(this.createTerminal(t)));

        container.appendChild(lineStrip);
        container.appendChild(controlStrip);

        // Overload Terminals (95/96)
        const overloadStrip = document.createElement('div');
        overloadStrip.className = 'terminal-strip';
        overloadStrip.style.marginBottom = '10px';
        ['95', '96'].forEach(t => overloadStrip.appendChild(this.createTerminal(t)));

        container.appendChild(overloadStrip);
        container.appendChild(loadStrip);

        // Visual indicator for contactor state
        this.armature = document.createElement('div');
        this.armature.style.width = '80%';
        this.armature.style.height = '20px';
        this.armature.style.background = '#111';
        this.armature.style.margin = '10px auto';
        this.armature.style.border = '1px solid #555';
        this.armature.style.transition = 'transform 0.1s';
        this.armature.textContent = "OPEN";
        this.armature.style.color = '#555';
        this.armature.style.textAlign = 'center';
        this.armature.style.fontSize = '10px';
        this.armature.style.lineHeight = '20px';

        container.insertBefore(this.armature, controlStrip);

        return container;
    }

    setClosed(isClosed) {
        this.state.closed = isClosed;
        if (isClosed) {
            this.armature.style.transform = 'translateY(2px)';
            this.armature.style.background = '#000';
            this.armature.style.boxShadow = 'inset 0 2px 5px rgba(0,0,0,0.8)';
            this.armature.textContent = "CLOSED";
            this.armature.style.color = '#0f0';
        } else {
            this.armature.style.transform = 'translateY(0)';
            this.armature.style.background = '#111';
            this.armature.style.boxShadow = 'none';
            this.armature.textContent = "OPEN";
            this.armature.style.color = '#555';
        }
    }
}

class PushButtonStation extends Component {
    renderContent() {
        const container = document.createElement('div');

        // Start Button (NO)
        const startBtn = document.createElement('div');
        startBtn.className = 'push-button btn-start';
        startBtn.addEventListener('mousedown', () => this.emitStateChange('start', true));
        startBtn.addEventListener('mouseup', () => this.emitStateChange('start', false));
        startBtn.addEventListener('mouseleave', () => this.emitStateChange('start', false));

        const startTerminals = document.createElement('div');
        startTerminals.className = 'terminal-strip';
        startTerminals.appendChild(this.createTerminal('3')); // NO Input
        startTerminals.appendChild(this.createTerminal('4')); // NO Output

        // Stop Button (NC)
        const stopBtn = document.createElement('div');
        stopBtn.className = 'push-button btn-stop';
        stopBtn.addEventListener('mousedown', () => this.emitStateChange('stop', true)); // Pressed = Open
        stopBtn.addEventListener('mouseup', () => this.emitStateChange('stop', false));
        stopBtn.addEventListener('mouseleave', () => this.emitStateChange('stop', false));

        const stopTerminals = document.createElement('div');
        stopTerminals.className = 'terminal-strip';
        stopTerminals.appendChild(this.createTerminal('1')); // NC Input
        stopTerminals.appendChild(this.createTerminal('2')); // NC Output

        container.appendChild(stopBtn);
        container.appendChild(stopTerminals);
        container.appendChild(document.createElement('hr'));
        container.appendChild(startBtn);
        container.appendChild(startTerminals);

        this.state = { startPressed: false, stopPressed: false };
        return container;
    }

    emitStateChange(btn, pressed) {
        if (btn === 'start') this.state.startPressed = pressed;
        if (btn === 'stop') this.state.stopPressed = pressed;
        document.dispatchEvent(new CustomEvent('component-state-change'));
    }
}

class Motor extends Component {
    renderContent() {
        const container = document.createElement('div');
        container.style.display = 'flex';
        container.style.flexDirection = 'column';
        container.style.alignItems = 'center';

        const motorBody = document.createElement('div');
        motorBody.id = 'motor-body'; // For styling if needed

        // Shaft
        this.shaft = document.createElement('div');
        this.shaft.id = 'motor-shaft';

        // Terminals
        const strip = document.createElement('div');
        strip.className = 'terminal-strip';
        strip.style.width = '100%';
        strip.style.marginTop = '20px';
        ['T1', 'T2', 'T3'].forEach(t => strip.appendChild(this.createTerminal(t)));

        container.appendChild(this.shaft);
        container.appendChild(strip);
        return container;
    }

    setRunning(isRunning) {
        if (isRunning) {
            this.shaft.classList.add('spinning');
        } else {
            this.shaft.classList.remove('spinning');
        }
    }
}
class WireManager {
    constructor(svgContainer) {
        this.svg = svgContainer;
        this.wires = []; // { id, startTerminal, endTerminal, pathElement, color }
        this.dragState = null; // { startTerminal, tempPath }
        // Removed green (#27ae60) as requested. 
        // Keeping Purple, Orange, Yellow for control wires.
        this.colors = ['#9b59b6', '#e67e22', '#f1c40f'];
        this.colorIndex = 0;
        this.history = []; // Stack of actions: { type: 'add'|'remove', wireData: {...} }
    }

    getTerminalCenter(terminal) {
        const rect = terminal.querySelector('.screw-head').getBoundingClientRect();
        const svgRect = this.svg.getBoundingClientRect();
        return {
            x: rect.left + rect.width / 2 - svgRect.left,
            y: rect.top + rect.height / 2 - svgRect.top
        };
    }

    log(msg) {
        const c = document.getElementById('debug-console');
        if (c) {
            c.innerHTML += `<div>${msg}</div>`;
            c.scrollTop = c.scrollHeight;
        }
    }

    startDrag(terminal, event) {
        this.log(`StartDrag: ${terminal.dataset.id}`);
        event.preventDefault(); // Prevent text selection/native drag
        const startPt = this.getTerminalCenter(terminal);

        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('class', 'cable');

        // Smart Color Selection
        const id = terminal.dataset.id || "";
        // Load Side Colors: Black (L1/T1), Red (L2/T2), Blue (L3/T3)
        if (id.includes('L1') || id.includes('T1')) {
            this.currentColor = '#000000';
        } else if (id.includes('L2') || id.includes('T2')) {
            this.currentColor = '#c0392b';
        } else if (id.includes('L3') || id.includes('T3')) {
            this.currentColor = '#2980b9';
        } else {
            this.currentColor = this.colors[this.colorIndex % this.colors.length];
        }

        path.style.stroke = this.currentColor;
        path.style.opacity = '0.7';
        path.style.pointerEvents = 'none'; // Important: Don't block mouse events while dragging

        this.svg.appendChild(path);

        this.dragState = {
            startTerminal: terminal,
            pathElement: path,
            startPt: startPt,
            color: this.currentColor
        };
    }

    onDrag(event) {
        if (!this.dragState) return;

        const svgRect = this.svg.getBoundingClientRect();
        const currentX = event.clientX - svgRect.left;
        const currentY = event.clientY - svgRect.top;

        const d = this.calculatePath(this.dragState.startPt.x, this.dragState.startPt.y, currentX, currentY);
        this.dragState.pathElement.setAttribute('d', d);

        // Visual Snap Feedback
        const mouseX = event.clientX;
        const mouseY = event.clientY;
        const terminals = document.querySelectorAll('.terminal');
        let closest = null;
        let minDist = 50; // Snap radius

        // Reset all highlights
        terminals.forEach(t => t.style.boxShadow = 'none');

        terminals.forEach(t => {
            if (t === this.dragState.startTerminal) return;

            const rect = t.getBoundingClientRect();
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;
            const dist = Math.sqrt(Math.pow(mouseX - cx, 2) + Math.pow(mouseY - cy, 2));

            if (dist < minDist) {
                minDist = dist;
                closest = t;
            }
        });

        if (closest) {
            closest.style.boxShadow = '0 0 10px 5px rgba(46, 204, 113, 0.8)'; // Green glow
            this.dragState.snapCandidate = closest;
            // this.log(`Snap Candidate: ${closest.dataset.id}`); // Too spammy
        } else {
            this.dragState.snapCandidate = null;
        }
    }

    endDrag(targetTerminal, event) {
        if (!this.dragState) return;
        this.log(`EndDrag. Target: ${targetTerminal ? targetTerminal.dataset.id : 'null'}`);

        // 1. Priority: Snap Candidate (from onDrag)
        if (this.dragState.snapCandidate) {
            targetTerminal = this.dragState.snapCandidate;
            targetTerminal.style.boxShadow = 'none';
            this.log(`Used SnapCandidate: ${targetTerminal.dataset.id}`);
        }
        // 2. Fallback: Check distance now (in case mouse moved fast)
        else if (event) {
            const mouseX = event.clientX;
            const mouseY = event.clientY;
            const terminals = document.querySelectorAll('.terminal');
            let closest = null;
            let minDist = 50;

            terminals.forEach(t => {
                if (t === this.dragState.startTerminal) return;
                const rect = t.getBoundingClientRect();
                const cx = rect.left + rect.width / 2;
                const cy = rect.top + rect.height / 2;
                const dist = Math.sqrt(Math.pow(mouseX - cx, 2) + Math.pow(mouseY - cy, 2));
                if (dist < minDist) {
                    minDist = dist;
                    closest = t;
                }
            });
            if (closest) {
                targetTerminal = closest;
                this.log(`Used Fallback Distance: ${targetTerminal.dataset.id}`);
            }
        }

        if (targetTerminal && targetTerminal !== this.dragState.startTerminal) {
            this.createWire(this.dragState.startTerminal, targetTerminal, this.dragState.color);
            this.log(`Wire Created!`);
            // Don't cycle if it's a Load color (Black, Red, Blue)
            if (!['#000000', '#c0392b', '#2980b9'].includes(this.dragState.color)) {
                this.colorIndex++;
            }
        } else {
            this.log(`Wire Aborted. Target invalid or same.`);
        }

        this.dragState.pathElement.remove();
        this.dragState = null;
        document.querySelectorAll('.terminal').forEach(t => t.style.boxShadow = 'none');
    }

    createWire(t1, t2, color, isUndo = false) {
        const exists = this.wires.some(w =>
            (w.startTerminal === t1 && w.endTerminal === t2) ||
            (w.startTerminal === t2 && w.endTerminal === t1)
        );
        if (exists) return;

        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('class', 'cable');
        path.style.stroke = color;

        path.addEventListener('dblclick', (e) => {
            this.removeWire(path);
            document.dispatchEvent(new CustomEvent('component-state-change'));
        });

        this.svg.appendChild(path);

        const wire = {
            id: Date.now(),
            startTerminal: t1,
            endTerminal: t2,
            pathElement: path,
            color: color
        };

        this.wires.push(wire);
        this.updateWirePath(wire);

        if (!isUndo) {
            this.history.push({ type: 'add', wireData: { t1, t2, color } });
        }
    }

    removeWire(pathElement, isUndo = false) {
        const idx = this.wires.findIndex(w => w.pathElement === pathElement);
        if (idx > -1) {
            const wire = this.wires[idx];
            if (!isUndo) {
                this.history.push({ type: 'remove', wireData: { t1: wire.startTerminal, t2: wire.endTerminal, color: wire.color } });
            }
            this.wires[idx].pathElement.remove();
            this.wires.splice(idx, 1);
        }
    }

    undo() {
        if (this.history.length === 0) return;
        const action = this.history.pop();

        if (action.type === 'add') {
            const wire = this.wires.find(w =>
                w.startTerminal === action.wireData.t1 &&
                w.endTerminal === action.wireData.t2
            );
            if (wire) {
                this.removeWire(wire.pathElement, true);
            }
        } else if (action.type === 'remove') {
            this.createWire(action.wireData.t1, action.wireData.t2, action.wireData.color, true);
        }
        document.dispatchEvent(new CustomEvent('component-state-change'));
    }

    clearAll() {
        while (this.wires.length > 0) {
            this.wires[0].pathElement.remove();
            this.wires.shift();
        }
        this.history = [];
    }

    calculatePath(x1, y1, x2, y2) {
        const dist = Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
        const sag = Math.min(dist * 0.2, 100) + 20;

        const cp1x = x1;
        const cp1y = y1 + sag;
        const cp2x = x2;
        const cp2y = y2 + sag;

        return `M ${x1} ${y1} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${x2} ${y2}`;
    }

    updateWirePath(wire) {
        const p1 = this.getTerminalCenter(wire.startTerminal);
        const p2 = this.getTerminalCenter(wire.endTerminal);
        const d = this.calculatePath(p1.x, p1.y, p2.x, p2.y);
        wire.pathElement.setAttribute('d', d);
    }

    animateCables() {
        // If we want physics (swinging), we'd update control points here
        // For now, just static dangle is fine, but we might want to update on window resize
        // this.wires.forEach(w => this.updateWirePath(w));
    }

    getConnections() {
        // Return adjacency list or edge list for simulation
        return this.wires.map(w => ({
            from: w.startTerminal.dataset.id,
            to: w.endTerminal.dataset.id
        }));
    }
}
class Simulation {
    constructor(components) {
        this.components = components;
        this.compMap = {};
        this.hasRunSuccessfully = false; // New Flag
        components.forEach(c => this.compMap[c.id] = c);
    }

    // Main.js will assign this
    setWireManager(wm) {
        this.wireManager = wm;
    }

    update() {
        if (!this.wireManager) return;

        // Ensure compMap is populated (components are added after Simulation construction)
        this.compMap = {};
        this.components.forEach(c => this.compMap[c.id] = c);

        const connections = this.wireManager.getConnections();

        // 1. Build Adjacency List (Nodes are Terminal IDs)
        const adj = {};
        const addEdge = (a, b) => {
            if (!adj[a]) adj[a] = [];
            if (!adj[b]) adj[b] = [];
            adj[a].push(b);
            adj[b].push(a);
        };

        connections.forEach(conn => addEdge(conn.from, conn.to));
        this.lastAdj = adj; // Cache for multimeter

        // 2. Internal Component Connections (The "Logic" inside the black boxes)
        // Power Supply: L1, L2, L3 are sources.
        // Starter: 
        //   L1-T1 (Main Contact)
        //   L2-T2 (Main Contact)
        //   L3-T3 (Main Contact)
        //   13-14 (Aux Contact)
        //   A1-A2 (Coil)
        // Push Button:
        //   1-2 (NC Stop)
        //   3-4 (NO Start)

        // We need to determine if the Coil (A1-A2) is energized.
        // To do this, we trace from Power L1/L2/L3 to A1 and A2.

        // Let's simplify: Assume Control Circuit is 120V or just "Phase to Phase" or "Phase to Neutral".
        // For this sim, let's say we need a path from L1 to A1 and L2 to A2 (or vice versa).

        const energized = this.checkCoilEnergized(adj);

        // Update Contactor State
        const starter = this.compMap['motor-starter'];
        starter.setClosed(energized);

        // Check Motor
        let motorRunning = false;
        if (energized) {
            // Check if Motor T1, T2, T3 are connected to Power L1, L2, L3
            // Since contactor is closed, L1 connects to T1 (internal), etc.
            motorRunning = this.checkMotorPower(adj);
        }
        const motor = this.compMap['motor'];
        if (motorRunning) {
            motor.setRunning(true);
            if (!this.hasRunSuccessfully) {
                this.hasRunSuccessfully = true;
                this.unlockScenarios();
            }
        } else {
            motor.setRunning(false);
        }

        this.updateDiagnostics(energized ? 'ENERGIZED' : 'DE-ENERGIZED', motorRunning ? 'RUNNING' : 'STOPPED');
    }

    unlockScenarios() {
        const notification = document.getElementById('scenario-unlock-notification');
        const panel = document.getElementById('scenario-panel');

        if (notification && panel) {
            // Show Notification
            notification.style.opacity = '1';
            setTimeout(() => {
                notification.style.opacity = '0';
            }, 4000);

            // Show Panel
            panel.style.display = 'flex';
            this.setupScenarioButtons();
        }
    }

    setupScenarioButtons() {
        const btns = document.querySelectorAll('.scenario-btn');
        btns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                // UI Toggle
                btns.forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');

                // Load Fault
                const scenario = e.target.dataset.scenario;
                this.loadScenario(scenario);
            });
        });
    }

    loadScenario(type) {
        const starter = this.compMap['motor-starter'];
        const pb = this.compMap['push-button-station'];

        // Reset All
        starter.faults = { coil: 'GOOD', overload: 'NORMAL' };
        pb.faults = { startContact: 'GOOD', stopContact: 'GOOD' };

        console.log("Loading Scenario:", type);

        switch (type) {
            case 'normal':
                break; // All good
            case 'fault1': // Open Coil
                starter.faults.coil = 'OPEN';
                break;
            case 'fault2': // Tripped OL
                starter.faults.overload = 'TRIPPED';
                break;
            case 'fault3': // Bad Stop
                pb.faults.stopContact = 'OPEN';
                break;
        }

        // Force Update
        this.update();
    }

    updateDiagnostics(coilState, motorState) {
        const div = document.getElementById('diagnostics');
        if (!div) return;
        div.textContent = `SYSTEM DIAGNOSTICS
------------------
Coil State:  ${coilState ? 'ENERGIZED' : 'DE-ENERGIZED'}
Motor State: ${motorState ? 'RUNNING' : 'STOPPED'}
        `;
    }

    // BFS to find if target is reachable from source
    isConnected(adj, startNode, targetNode, internalConnections = []) {
        // internalConnections: Array of {u, v} pairs that are internally connected

        const q = [startNode];
        const visited = new Set([startNode]);

        while (q.length > 0) {
            const u = q.shift();
            if (u === targetNode) return true;

            // External Wires
            if (adj[u]) {
                for (const v of adj[u]) {
                    if (!visited.has(v)) {
                        visited.add(v);
                        q.push(v);
                    }
                }
            }

            // Internal Connections (e.g. NC button)
            for (const conn of internalConnections) {
                if (conn.u === u && !visited.has(conn.v)) {
                    visited.add(conn.v);
                    q.push(conn.v);
                }
                if (conn.v === u && !visited.has(conn.u)) {
                    visited.add(conn.u);
                    q.push(conn.u);
                }
            }

        }
        return false;
    }

    checkCoilEnergized(adj) {
        // Sources (Any pair of L1, L2, L3 can be 208V)
        const sources = ['power-supply-L1', 'power-supply-L2', 'power-supply-L3'];

        // Coil Terminals
        const A1 = 'motor-starter-A1';
        const A2 = 'motor-starter-A2';

        // Internal Logic of Components
        const internal = [];

        // Push Button Station
        const pb = this.compMap['push-button-station'];
        // Stop (NC): 1-2 is connected unless pressed OR Faulted (OPEN)
        if (!pb.state.stopPressed && (!pb.faults || pb.faults.stopContact === 'GOOD')) {
            internal.push({ u: 'push-button-station-1', v: 'push-button-station-2' });
        }
        // Start (NO): 3-4 is connected if pressed AND Not Faulted
        if (pb.state.startPressed && (!pb.faults || pb.faults.startContact === 'GOOD')) {
            internal.push({ u: 'push-button-station-3', v: 'push-button-station-4' });
        }

        // Starter Aux Contact (NO): 13-14 connected if coil was ALREADY energized (Latching)
        const starter = this.compMap['motor-starter'];
        if (starter.state.closed) {
            internal.push({ u: 'motor-starter-13', v: 'motor-starter-14' });
        }

        // Overload Contact (NC): 95-96 is always connected unless TRIPPED
        if (starter.faults.overload === 'NORMAL') {
            internal.push({ u: 'motor-starter-95', v: 'motor-starter-96' });
        }

        // Logic:
        // We need to find if A1 is connected to Source X AND A2 is connected to Source Y
        // WHERE X != Y.

        // Check if Coil is Faulty (OPEN)
        if (starter.faults.coil === 'OPEN') return false;

        // 1. Find which sources reach A1
        const sourcesReachingA1 = sources.filter(s => this.isConnected(adj, s, A1, internal));

        // 2. Find which sources reach A2
        const sourcesReachingA2 = sources.filter(s => this.isConnected(adj, s, A2, internal));

        // 3. Check for any valid pair
        for (const s1 of sourcesReachingA1) {
            for (const s2 of sourcesReachingA2) {
                if (s1 !== s2) return true; // Valid potential difference found!
            }
        }

        return false;
    }

    checkMotorPower(adj) {
        // Assuming Contactor is CLOSED (handled in update)
        // We need L1->MotorT1, L2->MotorT2, L3->MotorT3

        const internal = [
            { u: 'motor-starter-L1', v: 'motor-starter-T1' },
            { u: 'motor-starter-L2', v: 'motor-starter-T2' },
            { u: 'motor-starter-L3', v: 'motor-starter-T3' }
        ];

        const p1 = this.isConnected(adj, 'power-supply-L1', 'motor-T1', internal);
        const p2 = this.isConnected(adj, 'power-supply-L2', 'motor-T2', internal);
        const p3 = this.isConnected(adj, 'power-supply-L3', 'motor-T3', internal);

        return p1 && p2 && p3;
    }

    // --- Multimeter Interface ---

    checkContinuity(id1, id2) {
        // Build Adjacency Graph (Snapshot)
        // Note: This duplicates code from update(), might want to cache 'adj' graph in 'this.adj'
        // For efficiency, let's just Cache it in update()
        if (!this.lastAdj) return false;

        // Simple Version: Check if they are electrically connected in the CURRENT state.
        return this.isConnected(this.lastAdj, id1, id2, this.getInternalConnections(true));
    }

    getVoltage(terminalId) {
        // Return { phase: 'L1'|'L2'|'L3'|null, potential: 208 }
        // We need to trace from Power Supply Sources to this terminal.

        if (!this.lastAdj) return null;

        const sources = ['power-supply-L1', 'power-supply-L2', 'power-supply-L3'];
        const internal = this.getInternalConnections();

        for (const s of sources) {
            if (this.isConnected(this.lastAdj, s, terminalId, internal)) {
                return { phase: s.replace('power-supply-', '') };
            }
        }
        return null;
    }

    getInternalConnections(includePassive = false) {
        // Returns list of internal component connections based on current state
        const internal = [];
        const pb = this.compMap['push-button-station'];
        const starter = this.compMap['motor-starter'];

        // Button Logic
        if (!pb.state.stopPressed && (!pb.faults || pb.faults.stopContact === 'GOOD'))
            internal.push({ u: 'push-button-station-1', v: 'push-button-station-2' });

        if (pb.state.startPressed && (!pb.faults || pb.faults.startContact === 'GOOD'))
            internal.push({ u: 'push-button-station-3', v: 'push-button-station-4' });

        // Starter Aux & Power contacts
        if (starter.state.closed) {
            internal.push({ u: 'motor-starter-13', v: 'motor-starter-14' });
            internal.push({ u: 'motor-starter-L1', v: 'motor-starter-T1' });
            internal.push({ u: 'motor-starter-L2', v: 'motor-starter-T2' });
            internal.push({ u: 'motor-starter-L3', v: 'motor-starter-T3' });
        }

        // Overload (NC)
        if (starter.faults.overload === 'NORMAL')
            internal.push({ u: 'motor-starter-95', v: 'motor-starter-96' });

        // Coil (Always connected unless Open)
        if (starter.faults.coil === 'GOOD') {
            internal.push({ u: 'motor-starter-A1', v: 'motor-starter-A2' });
        }

        return internal;
    }
}
// Imports removed


document.addEventListener('DOMContentLoaded', () => {
    const app = new App();
    app.init();
});

class App {
    constructor() {
        this.components = [];
        this.wireManager = new WireManager(document.getElementById('cable-layer'));
        this.simulation = new Simulation(this.components);
        this.simulation.setWireManager(this.wireManager);
        this.multimeter = null; // Will be initialized after DOM
    }

    init() {
        this.createComponents();
        this.setupInteraction();
        this.multimeter = new Multimeter(this.simulation);
        this.startSimulationLoop();
    }

    createComponents() {
        // Power Supply
        const powerSupply = new PowerSupply('power-supply', '208V 3Φ Power');
        document.getElementById('power-row').appendChild(powerSupply.element);
        this.components.push(powerSupply);

        // Motor Starter (Contactor + Overload)
        const starter = new MotorStarter('motor-starter', 'NEMA Size 1 Starter');
        document.getElementById('control-row').appendChild(starter.element);
        this.components.push(starter);

        // Push Button Station
        const pbStation = new PushButtonStation('push-button-station', 'Start/Stop');
        document.getElementById('control-row').appendChild(pbStation.element);
        this.components.push(pbStation);

        // Motor
        const motor = new Motor('motor', '3Φ Induction Motor');
        document.getElementById('motor-row').appendChild(motor.element);
        this.components.push(motor);
    }

    setupInteraction() {
        // Global event listener for terminals
        document.addEventListener('mousedown', (e) => {
            const terminal = e.target.closest('.terminal');
            if (terminal) {
                this.wireManager.startDrag(terminal, e);
            }
        });

        document.addEventListener('mousemove', (e) => {
            this.wireManager.onDrag(e);
        });

        document.addEventListener('mouseup', (e) => {
            const terminal = e.target.closest('.terminal');
            this.wireManager.endDrag(terminal, e);
            this.simulation.update(); // Update sim on connection change
        });

        // Listen for component state changes (buttons)
        document.addEventListener('component-state-change', () => {
            this.simulation.update();
        });

        document.getElementById('btn-clear').addEventListener('click', () => {
            this.wireManager.clearAll();
            this.simulation.update();
        });

        document.getElementById('btn-undo').addEventListener('click', () => {
            this.wireManager.undo();
            this.simulation.update();
        });
    } // End of setupInteraction method

    startSimulationLoop() {
        // For animations that need continuous updates
        const loop = () => {
            this.wireManager.animateCables();
            requestAnimationFrame(loop);
        };
        loop();
    }
} // End App Class

// Multimeter Class
class Multimeter {
    constructor(simulation) {
        this.simulation = simulation;
        this.mode = 'OFF'; // OFF, VAC, OHM, CONT
        this.probes = {
            red: { element: null, terminalId: null },
            black: { element: null, terminalId: null }
        };

        // Audio Context for Beep
        this.audioCtx = null;
        this.oscillator = null;
        this.gainNode = null;

        this.initUI();
    }

    initUI() {
        // Create Probes
        const storedProbes = document.getElementById('probe-storage').children;
        if (storedProbes.length === 0) {
            const storage = document.getElementById('probe-storage');
            this.createProbe('red', storage);
            this.createProbe('black', storage);
        }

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

        // Initial positioning
        probe.style.position = 'absolute';

        // Default positions relative to meter
        const meterRect = document.getElementById('multimeter').getBoundingClientRect();

        // We will just append and let CSS handle initial layout or user drag
        container.appendChild(probe);

        this.probes[color].element = probe;
        this.makeDraggable(probe, color);
    }

    rotateDial() {
        const dial = document.getElementById('meter-dial');
        let deg = 0;
        if (this.mode === 'OFF') {
            this.mode = 'VAC'; // Right
            deg = 90;
        } else if (this.mode === 'VAC') {
            this.mode = 'CONT'; // Bottom
            deg = 180;
        } else if (this.mode === 'CONT') {
            this.mode = 'OHM'; // Left
            deg = 270;
        } else {
            this.mode = 'OFF';
            deg = 0;
        }
        dial.style.transform = `rotate(${deg}deg)`;
        this.stopBeep(); // Silence when switching
        this.updateReading();
    }

    makeDraggable(el, color) {
        let isDragging = false;
        let startX, startY;

        el.addEventListener('mousedown', (e) => {
            isDragging = true;
            startX = e.clientX;
            startY = e.clientY;

            // Move to body to escape any overflow:hidden or relative containers
            document.body.appendChild(el);
            el.style.position = 'fixed';
            el.style.zIndex = 9999;
            el.style.left = (e.clientX - 10) + 'px';
            el.style.top = (e.clientY + 10) + 'px';

            e.preventDefault();
        });

        document.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            el.style.left = (e.clientX - 10) + 'px';
            el.style.top = (e.clientY + 10) + 'px';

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

                // Visual Snap (Global Fixed Coordinates)
                const rect = terminal.getBoundingClientRect();
                el.style.left = (rect.left + rect.width / 2 - 10) + 'px';
                el.style.top = (rect.top + 20) + 'px';

            } else {
                this.probes[color].terminalId = null;
                // Return to storage if dropped in void
                const storage = document.getElementById('probe-storage');
                storage.appendChild(el);
                el.style.position = 'relative'; // Reset to flow
                el.style.left = 'auto';
                el.style.top = 'auto';
                el.style.zIndex = '';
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

    playBeep() {
        if (!this.audioCtx) {
            this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (this.oscillator) return; // Already playing

        this.oscillator = this.audioCtx.createOscillator();
        this.gainNode = this.audioCtx.createGain();

        this.oscillator.type = 'square';
        this.oscillator.frequency.setValueAtTime(2000, this.audioCtx.currentTime); // 2kHz beep
        this.gainNode.gain.setValueAtTime(0.1, this.audioCtx.currentTime); // Low volume

        this.oscillator.connect(this.gainNode);
        this.gainNode.connect(this.audioCtx.destination);
        this.oscillator.start();
    }

    stopBeep() {
        if (this.oscillator) {
            this.oscillator.stop();
            this.oscillator.disconnect();
            this.oscillator = null;
        }
    }

    updateReading() {
        const display = document.getElementById('meter-display');

        if (this.mode === 'OFF') {
            display.textContent = '';
            this.stopBeep();
            return;
        }

        const t1 = this.probes.red.terminalId;
        const t2 = this.probes.black.terminalId;

        // Continuity Mode (Beep)
        if (this.mode === 'CONT') {
            if (!t1 || !t2) {
                display.textContent = 'OL';
                this.stopBeep();
                return;
            }
            if (t1 === t2) {
                display.textContent = 'SHORT';
                this.playBeep();
                return;
            }

            const isConnected = this.simulation.checkContinuity(t1, t2);
            if (isConnected) {
                display.textContent = 'SHORT';
                this.playBeep();
            } else {
                display.textContent = 'OL';
                this.stopBeep();
            }
            return;
        }

        // Resistance (No Beep)
        if (this.mode === 'OHM') {
            this.stopBeep();
            if (!t1 || !t2) {
                display.textContent = 'OL';
                return;
            }
            if (t1 === t2) {
                display.textContent = '0.0 Ω';
                return;
            }

            const isConnected = this.simulation.checkContinuity(t1, t2);
            display.textContent = isConnected ? '0.2 Ω' : 'OL';
            return;
        }

        // Voltage
        if (this.mode === 'VAC') {
            this.stopBeep();
            if (!t1 || !t2) {
                display.textContent = '0.0 V';
                return;
            }

            const v1 = this.simulation.getVoltage(t1);
            const v2 = this.simulation.getVoltage(t2);

            if (v1 && v2) {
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
