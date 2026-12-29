# AGRI-FLOW — Smart Agricultural Procurement Flow Optimization Platform

> **From Token-Based Procurement to Flow-Based Procurement**  
> *"Know when to leave. Know when you'll be served."*

---

## Executive Overview

**AGRI-FLOW** is a real-time operating system for agricultural procurement centres developed to solve **SIH Problem Statement 26032**. 

Traditional agricultural procurement systems rely on static token-based queues where farmers must travel early and wait physically at congested procurement yards without visibility into live processing delays, station bottlenecks, or equipment breakdowns.

AGRI-FLOW shifts the paradigm to **Flow-Based Procurement**:
1. **Models the Procurement Centre as a Multi-Stage System** (`ARRIVAL` $\rightarrow$ `AUTHENTICATION` $\rightarrow$ `QUALITY` $\rightarrow$ `WEIGHMENT` $\rightarrow$ `DOCUMENTATION` $\rightarrow$ `LOADING`).
2. **Predicts Workload & Bottlenecks** via live queue theory and workload unit calculations (0–10 qtl = 1.0, 10–25 qtl = 1.5, 25–50 qtl = 2.5, 50–100 qtl = 4.0 units).
3. **Leave-Home Departure Intelligence**: Calculates precise home departure times based on transport mode (Walking, Bike, Tractor, Car) so farmers remain in a **Virtual Waiting Room** until their turn approaches.
4. **Capacity-Aware Slot Scheduling**: Recommends alternative time slots or nearby authorized centres when a requested window reaches processing or weighbridge capacity.
5. **Operational 2D Digital Twin & What-If Simulator**: Allows district administrators to model hardware failures (e.g. offline weighbridge, inspector away), deploy backup staff, or balance farmer load across centres.

---

## Key Differentiators

| Capability | Legacy Token Systems | AGRI-FLOW Platform |
| :--- | :--- | :--- |
| **Procurement Model** | Static Queueing / Calendar Booking | **Dynamic Multi-Stage Flow Engine** |
| **Farmer Departure** | Farmer waits physically all day at centre | **Leave-Home Intelligence & Virtual Waiting Room** |
| **Bottleneck Detection** | Manual discovery after crowd congestion | **Real-Time Bottleneck Radar** (+74m delay impact alerts) |
| **Slot Scheduling** | Fixed time slot count | **Workload & Capacity-Aware Slot Engine** |
| **District Command** | End-of-day static PDF reports | **Live 2D Digital Twin & What-If Simulator** |

---

## Integration-First Operational Layer

AGRI-FLOW is designed as an **integration-first operational layer** on top of existing government infrastructure. It does not replace core government registries:
- **FRUITS / FAPSS Integration**: Mock adapters for farmer identity & land records verification.
- **PFMS / DBT Gateway**: Direct Benefit Transfer payout initiation mock adapters.
- **SMS & IVR Provider**: Real-time notification log streams.

> [!NOTE]
> All government interfaces are provided via clean mock adapters labeled as `"Government Integration Adapter — Prototype"`.

---

## Role-Based Dashboards & Demo Credentials

| Role | Access URL | Demo Credentials | Key Features |
| :--- | :--- | :--- | :--- |
| **Farmer** | Switcher in Navbar | `farmer@demo.com` / `password123` | Token A124, Virtual Waiting Room, Leave-home time, Capacity slot booker, Procurement timeline |
| **Centre Operator** | Switcher in Navbar | `operator@demo.com` / `password123` | Station queue manager, Quality grading modal, Digital weighbridge scale mock, Offline mode |
| **District Admin** | Switcher in Navbar | `admin@demo.com` / `password123` | 20 Karnataka centres map heatmap, Bottleneck radar, 2D digital twin, What-if simulator, Replay |
| **Hero Demo Mode** | `/demo` | N/A | Interactive SIH presentation triggers (`[Quality Fail]`, `[Deploy Inspector]`, `[Reroute Farmers]`) |

---

## SIH 5-Minute Hero Scenario Execution Guide

1. Navigate to `/demo` via the top-right **`/demo Hero Lab`** button.
2. Observe initial state: Kembhavi Procurement Centre (`CENTRE-07`), Queue: 48 farmers, Baseline ETA: ~165 mins.
3. Click **`1. Quality Inspector Fail`**:
   - Simulates 1 Quality Inspector going offline.
   - Queue spikes to 67, Bottleneck Radar turns **CRITICAL RED**, ETA jumps to 245 mins.
   - SMS stream broadcasts updated recommended departure times.
4. Click **`2. Deploy Backup Inspector`**:
   - Simulates District Admin approving simulation recommendation (+1 Quality Inspector).
   - Live ETA drops from 245 mins to 89 mins (76 minutes saved!).
5. Click **`3. Reroute to Centre B`**:
   - Reroutes 15 upcoming bookings to Shorapur Hub (`CENTRE-01`).
   - Kembhavi Centre returns to normal green operational status.

---

## Project Architecture & Tech Stack

```
agriflow/
├── server/
│   ├── index.ts                # Express REST & SSE Realtime API server
│   ├── dbInMemory.ts           # Fast zero-dependency database provider (20 Karnataka centres)
│   ├── testApi.ts              # Automated algorithm verification test suite
│   └── services/
│       ├── queueEngine.ts      # Multi-stage queue, workload units, leave-home calculation
│       ├── slotEngine.ts       # Capacity-aware slot booking engine
│       ├── simulationEngine.ts # What-if operational simulator & queue rescue engine
│       └── governmentAdapters.ts # FRUITS, FAPSS, DBT, PFMS, SMS & IVR mock adapters
├── src/
│   ├── components/
│   │   ├── Navbar.tsx          # Executive navigation header with role switcher
│   │   ├── BottleneckRadar.tsx # Live stage progress bars & mitigation suggestions
│   │   ├── DigitalTwin2D.tsx   # 2D operational schematic diagram
│   │   ├── DistrictMap.tsx     # Leaflet interactive map & congestion heatmap
│   │   ├── SimulationLab.tsx   # What-if scenario controls & Recharts comparison
│   │   └── VirtualWaitingRoom.tsx # Farmer departure intelligence & QR code token card
│   ├── pages/
│   │   ├── LandingPage.tsx     # Overview & problem statement alignment
│   │   ├── FarmerDashboard.tsx # Mobile-first farmer app
│   │   ├── OperatorDashboard.tsx # Operator station console & scale mock
│   │   ├── DistrictDashboard.tsx # High-level command center & timeline replay
│   │   └── DemoControlPanel.tsx  # Hero scenario execution lab (/demo)
│   ├── App.tsx                 # Application root
│   └── index.css               # Tailwind CSS & dark emerald design tokens
```

---

## Quickstart Instructions

### 1. Run Verification Test Suite
```bash
npm run test:api
```

### 2. Start Concurrent Development Server (Backend + Frontend)
```bash
npm run dev
```
- **Frontend App**: `http://localhost:3000`
- **Backend API**: `http://localhost:5000`

### 3. Build Production Bundle
```bash
npm run build
```

---

## Security & Data Minimization

- **Data Minimization**: Uses synthetic `Farmer Reference ID` and `Bank Reference ID` instead of real Aadhaar or bank account numbers.
- **Audit Logging**: Every station action (QR scan, quality approval, weighment entry, payment trigger) is recorded in immutable audit logs.
- **Offline-First Resilience**: Allows centre operators to process station queues locally during connectivity outages with automatic deterministic sync.
