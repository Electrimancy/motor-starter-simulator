export class WireManager {
    constructor(svgContainer) {
        this.svg = svgContainer;
        this.wires = []; // { id, startTerminal, endTerminal, pathElement, color }
        this.dragState = null; // { startTerminal, tempPath }
        this.colors = ['#e74c3c', '#2c3e50', '#27ae60', '#f1c40f', '#8e44ad'];
        this.colorIndex = 0;
    }

    getTerminalCenter(terminal) {
        const rect = terminal.querySelector('.screw-head').getBoundingClientRect();
        const svgRect = this.svg.getBoundingClientRect();
        return {
            x: rect.left + rect.width / 2 - svgRect.left,
            y: rect.top + rect.height / 2 - svgRect.top
        };
    }

    startDrag(terminal, event) {
        // Don't start drag if clicking existing wire? (Maybe later)

        const startPt = this.getTerminalCenter(terminal);

        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('class', 'cable');
        path.style.stroke = this.colors[this.colorIndex % this.colors.length];
        path.style.opacity = '0.7';

        this.svg.appendChild(path);

        this.dragState = {
            startTerminal: terminal,
            pathElement: path,
            startPt: startPt
        };
    }

    onDrag(event) {
        if (!this.dragState) return;

        const svgRect = this.svg.getBoundingClientRect();
        const currentX = event.clientX - svgRect.left;
        const currentY = event.clientY - svgRect.top;

        const d = this.calculatePath(this.dragState.startPt.x, this.dragState.startPt.y, currentX, currentY);
        this.dragState.pathElement.setAttribute('d', d);
    }

    endDrag(targetTerminal) {
        if (!this.dragState) return;

        if (targetTerminal && targetTerminal !== this.dragState.startTerminal) {
            // Create permanent wire
            this.createWire(this.dragState.startTerminal, targetTerminal, this.colors[this.colorIndex % this.colors.length]);
            this.colorIndex++;
        }

        // Cleanup temp drag
        this.dragState.pathElement.remove();
        this.dragState = null;
    }

    createWire(t1, t2, color) {
        // Check if wire already exists
        const exists = this.wires.some(w =>
            (w.startTerminal === t1 && w.endTerminal === t2) ||
            (w.startTerminal === t2 && w.endTerminal === t1)
        );
        if (exists) return;

        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('class', 'cable');
        path.style.stroke = color;

        // Add core highlight
        // const core = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        // core.setAttribute('class', 'cable-core');

        // Double click to delete
        path.addEventListener('dblclick', (e) => {
            this.removeWire(path);
            document.dispatchEvent(new CustomEvent('component-state-change')); // Re-calc logic
        });

        this.svg.appendChild(path);
        // this.svg.appendChild(core);

        const wire = {
            id: Date.now(),
            startTerminal: t1,
            endTerminal: t2,
            pathElement: path,
            // coreElement: core,
            color: color
        };

        this.wires.push(wire);
        this.updateWirePath(wire);
    }

    removeWire(pathElement) {
        const idx = this.wires.findIndex(w => w.pathElement === pathElement);
        if (idx > -1) {
            this.wires[idx].pathElement.remove();
            this.wires.splice(idx, 1);
        }
    }

    clearAll() {
        while (this.wires.length > 0) {
            this.wires[0].pathElement.remove();
            this.wires.shift();
        }
    }

    calculatePath(x1, y1, x2, y2) {
        // "Tidy but practical" - less sag than before, but still physical
        const dist = Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
        // Reduced sag factor: 0.2 instead of 0.5, cap at 100 instead of 300
        const sag = Math.min(dist * 0.2, 100) + 20;

        // Control points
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
        // wire.coreElement.setAttribute('d', d);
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
