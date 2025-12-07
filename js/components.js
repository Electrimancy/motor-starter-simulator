export class Component {
    constructor(id, label) {
        this.id = id;
        this.label = label;
        this.element = this.render();
        this.terminals = {}; // Map of id -> element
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

export class PowerSupply extends Component {
    renderContent() {
        const container = document.createElement('div');
        container.style.display = 'flex';
        container.style.flexDirection = 'column';
        container.style.height = '100%';

        const strip = document.createElement('div');
        strip.className = 'terminal-strip';

        ['L1', 'L2', 'L3'].forEach(t => {
            strip.appendChild(this.createTerminal(t));
        });

        container.appendChild(strip);
        return container;
    }
}

export class MotorStarter extends Component {
    constructor(id, label) {
        super(id, label);
        this.state = { closed: false };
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

export class PushButtonStation extends Component {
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

export class Motor extends Component {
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
