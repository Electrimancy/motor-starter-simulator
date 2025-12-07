# Motor Starter Simulator

A web-based simulator for wiring a 3-phase motor starter, inspired by the aesthetics of music production software.

## Features
- **Skeuomorphic Design**: Realistic components and dangling cables.
- **Drag-and-Drop Wiring**: Click a terminal and drag to another to connect.
- **Simulation**: Real-time logic for Start/Stop control circuits.
- **Components**:
    - 480V Power Supply
    - NEMA Starter (Contactor + Overload)
    - Start/Stop Push Button Station
    - 3-Phase Motor

## How to Run
1. Open `index.html` in a modern web browser.
2. No build step required (uses native ES modules).

## Wiring Guide (Standard 3-Wire Control)
To test the simulation, try wiring a standard latching circuit:

1. **Power Circuit**:
   - Power L1 -> Starter L1
   - Power L2 -> Starter L2
   - Power L3 -> Starter L3
   - Starter T1 -> Motor T1
   - Starter T2 -> Motor T2
   - Starter T3 -> Motor T3

2. **Control Circuit**:
   - Power L1 -> Stop 1 (NC Input)
   - Stop 2 -> Start 3 (NO Input)
   - Start 4 -> Starter A1 (Coil)
   - Starter A2 -> Power L2
   - *Latch (Holding Circuit)*:
     - Connect Starter 13 (Aux NO) to Start 3 (or Stop 2)
     - Connect Starter 14 (Aux NO) to Start 4 (or Coil A1)

3. **Operation**:
   - Press **Start** (Green): Contactor should close (turn black/green), Motor spins.
   - Release **Start**: Motor should stay running (if latch is wired correctly).
   - Press **Stop** (Red): Motor should stop.

## Controls
- **Click & Drag**: Create wire.
- **Double Click Wire**: Remove wire.
