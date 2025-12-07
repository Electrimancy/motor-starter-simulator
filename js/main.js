import { PowerSupply, MotorStarter, PushButtonStation, Motor } from './components.js';
import { WireManager } from './wire.js';
import { Simulation } from './simulation.js';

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
    }

    init() {
        this.createComponents();
        this.setupInteraction();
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
            this.wireManager.endDrag(terminal);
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
    }

    startSimulationLoop() {
        // For animations that need continuous updates
        const loop = () => {
            this.wireManager.animateCables();
            requestAnimationFrame(loop);
        };
        loop();
    }
}
