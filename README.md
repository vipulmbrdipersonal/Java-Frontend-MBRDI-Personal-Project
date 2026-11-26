
# Mercedes-Benz Vehicle Intelligence Frontend

React frontend for vehicle management and health monitoring.

## Requirements

- Node.js 18 or newer
- npm
- The eight Spring Boot microservices configured in `.env`

## Install

```bash
npm install
```

## Run

```bash
npm run dev
```

Open http://localhost:5173

## Build

```bash
npm run build
```

## Microservices

| Service | Port |
|---|---:|
| Auth | 8090 |
| Catalog | 8085 |
| Vehicle | 8086 |
| Purchase | 8087 |
| Telemetry | 8081 |
| Health | 8082 |
| Notification | 8083 |
| Dashboard | 8088 |

API endpoint paths are centralized in `src/api/endpoints.js`.
Verify those paths and request/response DTOs against the actual Spring Boot controllers before integration testing.

## Images

Place optional vehicle photographs in `public/assets/images`.
The application does not require those photographs to start.
The Mercedes-Benz logo is expected at `public/assets/images/mercedes-logo.svg`.
