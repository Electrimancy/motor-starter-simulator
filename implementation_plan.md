# Motor Starter Simulator - Implementation Plan (Phase 2)

## Objective
Expand the current simulation into a comprehensive troubleshooting training tool. The goal is to allow users to not only wire the circuit but also diagnose and fix common electrical faults using a virtual multimeter.

## Features

### 1. Component Health & Fault System
We will upgrade usage of `Component` classes to include health states.

*   **Motor Starter State**:
    *   `coilStatus`: 'GOOD' | 'OPEN' | 'SHORTED'
    *   `overloadStatus`: 'NORMAL' | 'TRIPPED' | 'BROKEN_NC'
    *   `contactCondition`: 'GOOD' | 'PITTED' | 'WELDED'
*   **Push Button State**:
    *   `contactStatus`: 'GOOD' | 'STUCK_OPEN' | 'STUCK_CLOSED'
*   **Wiring State**:
    *   Wires can technically have an 'OPEN' state (simulating a broken internal conductor).

### 2. Simulation Logic Updates
The `Simulation` engine (BFS connectivity check) needs to be aware of these attributes.
*   **Coil Logic**: verify `coilStatus` is 'GOOD' before engaging.
*   **Continuity Checks**: When checking path `L1 -> A1`, an internal break in a component (like a bad NC contact) must stop the traversal.

### 3. Virtual Multimeter
A draggable, interactive multimeter tool.
*   **Modes**:
    *   `OFF`: Display blank.
    *   `VAC` (Volts AC): Measures potential difference between Red and Black probes.
    *   `OHMS` (Resistance): Measures resistance path between probes.
*   **Probes**:
    *   Two draggable ends (Red, Black) that "snap" to terminals.
    *   Visual feedback when connected to a valid test point.
*   **Simulation**:
    *   **Volts**: If `PowerSupply` is active, calculate node voltages.
        *   L1/L2/L3 = 208V (relative to each other).
        *   Open connections = 0V diff (or floating).
    *   **Ohms**: Use the existing `isConnected` logic to check if Probes A and B are connected.
        *   If connected: Display `0.2 Ω` (nominal).
        *   If open: Display `OL` (Open Loop).
        *   If energized: Display "FUSE BLOWN" or Error flashing (safety lesson!).

### 4. Scenario Manager (Training Mode)
A new UI panel to select "Training Scenarios".
*   **Scenario 1: The Dead Loop** (Wire doesn't start). Fault: Open Coil.
*   **Scenario 2: The Hot Trip** (Starts then stops). Fault: Overload Trips immediately (Motor Amp draw high).
*   **Scenario 3: The Ghost Stop** (Won't stop). Fault: Welded Contacts or Shorted Start button.

## Roadmap

### Step 1: Refactor Component Data Structure
*   Update `MotorStarter`, `PushButton`, etc., to hold `faults` object.
*   Create a `FaultManager` class to inject these faults easily.

### Step 2: Build the Multimeter UI
*   Create `multimeter.js` and CSS.
*   Implement drag-and-drop for probes.
*   Add logic to detect which terminal a probe is touching.

### Step 3: Integrate Meter Logic
*   Connect the Multimeter display to the `Simulation` engine.
*    Implement specific voltage calculations (e.g. A1 vs L2).

### Step 4: Scenario UI
*   Create a dropdown menu for Scenarios.
*   Implement "Solve" / "Check Answer" logic.
