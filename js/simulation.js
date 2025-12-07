export class Simulation {
    constructor(components) {
        this.components = components;
        this.compMap = {};
        components.forEach(c => this.compMap[c.id] = c);
    }

    // Main.js will assign this
    setWireManager(wm) {
        this.wireManager = wm;
    }

    update() {
        if (!this.wireManager) return;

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
        if (energized) {
            // Check if Motor T1, T2, T3 are connected to Power L1, L2, L3
            // Since contactor is closed, L1 connects to T1 (internal), etc.
            const motorRunning = this.checkMotorPower(adj);
            this.compMap['motor'].setRunning(motorRunning);
        } else {
            this.compMap['motor'].setRunning(false);
        }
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
        // Sources
        const L1 = 'power-supply-L1';
        const L2 = 'power-supply-L2'; // Assuming 240V/480V control or similar

        // Coil Terminals
        const A1 = 'motor-starter-A1';
        const A2 = 'motor-starter-A2';

        // Internal Logic of Components
        const internal = [];

        // Push Button Station
        const pb = this.compMap['push-button-station'];
        // Stop (NC): 1-2 is connected unless pressed
        if (!pb.state.stopPressed) {
            internal.push({ u: 'push-button-station-1', v: 'push-button-station-2' });
        }
        // Start (NO): 3-4 is connected if pressed
        if (pb.state.startPressed) {
            internal.push({ u: 'push-button-station-3', v: 'push-button-station-4' });
        }

        // Starter Aux Contact (NO): 13-14 connected if coil was ALREADY energized (Latching)
        // This creates a loop dependency. 
        // Simple approach: Check if energized based on current state (which includes aux contact state from PREVIOUS frame? Or calculate steady state?)
        // For a latch, we need to know if the contactor IS closed.
        const starter = this.compMap['motor-starter'];
        if (starter.state.closed) {
            internal.push({ u: 'motor-starter-13', v: 'motor-starter-14' });
        }

        // Check L1 -> A1 AND L2 -> A2 (or crossed)
        // We need a complete circuit.
        // Let's assume control power comes from L1 and L2.

        // Path 1: L1 to A1
        const l1_a1 = this.isConnected(adj, L1, A1, internal);
        // Path 2: L2 to A2
        const l2_a2 = this.isConnected(adj, L2, A2, internal);

        // Also check reverse (L1->A2, L2->A1)
        const l1_a2 = this.isConnected(adj, L1, A2, internal);
        const l2_a1 = this.isConnected(adj, L2, A1, internal);

        return (l1_a1 && l2_a2) || (l1_a2 && l2_a1);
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
}
