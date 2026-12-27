# 📄 Real-Time Collaborative Document Editor

A full-stack collaborative documentation platform where users can create, share, and edit documents together in real time, with role-based access control and a full version history.

Built with **Go, PostgreSQL, Next.js, Tiptap, Yjs, and Hocuspocus**. The project focuses on backend architecture: authentication, authorization, optimistic concurrency control, transactional versioning, and real-time sync.

<!-- ![Demo](docs/demo.gif) -->

## ✨ Features

- JWT-based authentication
- Document CRUD
- Role-based access control (Owner, Admin, Editor, Viewer)
- Document sharing, member management, and accept/decline invitations
- Real-time collaborative editing using Yjs
- Live user presence and remote cursors
- WebSocket authentication and document-level authorization
- Periodic re-authorization of active collaboration connections
- Document version history and restoration
- Optimistic concurrency control (OCC) for metadata and checkpoint updates
- Atomic document and version updates using database transactions
- Single-call dashboard endpoint

## 🛠️ Tech Stack

| Layer | Technologies |
|---|---|
| **Backend** | ![Go](https://img.shields.io/badge/Go-00ADD8?style=flat-square&logo=go&logoColor=white) ![Chi](https://img.shields.io/badge/Chi-000000?style=flat-square&logo=go&logoColor=white) ![GORM](https://img.shields.io/badge/GORM-00ADD8?style=flat-square&logo=go&logoColor=white) ![JWT](https://img.shields.io/badge/JWT-000000?style=flat-square&logo=jsonwebtokens&logoColor=white) |
| **Collaboration server** | ![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white) ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white) ![Yjs](https://img.shields.io/badge/Yjs-FF4088?style=flat-square&logo=yjs&logoColor=white) ![Hocuspocus](https://img.shields.io/badge/Hocuspocus-7C3AED?style=flat-square&logoColor=white) |
| **Database / tooling** | ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white) ![Atlas (migrations)](https://img.shields.io/badge/Atlas_Migrations-46A2F1?style=flat-square&logo=atlas&logoColor=white) ![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white) |
| **Frontend** | ![Next.js](https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=next.js&logoColor=white) ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white) ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white) ![Tiptap](https://img.shields.io/badge/Tiptap-000000?style=flat-square&logo=tiptap&logoColor=white) ![@hocuspocus/provider](https://img.shields.io/badge/Hocuspocus_Provider-7C3AED?style=flat-square&logoColor=white) |
| **Communication** | ![REST API](https://img.shields.io/badge/REST_API-009688?style=flat-square&logo=fastapi&logoColor=white) ![WebSocket](https://img.shields.io/badge/WebSocket-010101?style=flat-square&logo=socketdotio&logoColor=white) |


| Layer | Technologies |
|---|---|
| Backend | Go, Chi, GORM, JWT |
| Collaboration Server | Node.js, TypeScript, Yjs, Hocuspocus |
| Database | PostgreSQL |
| Migrations | Atlas |
| Frontend | Next.js, TypeScript, Tailwind CSS, Tiptap |
| Communication | REST APIs, WebSockets |

## Architecture

The application uses two backend services with separate responsibilities:

- **Go API:** Authentication, authorization, document management, members, invitations, metadata, and transactional version history.
- **Hocuspocus server:** WebSocket sessions, Yjs sync, awareness (presence and cursors), and persistence of Yjs state.

Both services share the same PostgreSQL database and JWT signing secret.

### Communication flow

1. The frontend communicates with the Go API through REST endpoints for application operations.
2. For collaborative editing, the browser establishes a WebSocket connection to Hocuspocus.
3. Hocuspocus verifies the JWT and requests document-level authorization from the Go API.
4. Yjs synchronizes concurrent edits between connected clients.
5. Hocuspocus persists the encoded Yjs document state in `collaboration_states`.

![Architecture](backend/images/architecture.png)

> **Note:** The earlier Go WebSocket hub is still in the repository but is not used as the collaboration transport when the Hocuspocus URL is configured.

### Role-Based Access Control
Permissions are enforced on protected document operations and during WebSocket connection authorization.

![Roles](backend/images/roles.png)

**Admins cannot change the role of or remove another Admin.*

### Real-time collaboration flow

1. The client connects to Hocuspocus with its JWT.
2. Hocuspocus verifies the token and asks the Go API to authorize access to the document before the connection is established.
3. Yjs synchronizes edits between connected clients, merging concurrent changes automatically.
4. Awareness updates provide live user presence and remote cursors.
5. Hocuspocus persists the encoded Yjs state in the `collaboration_states` table.
5. Existing connections are re-authorized on incoming messages and every 5 seconds (configurable). Removed members and deleted documents lose their connection; role changes update write access.

### Persistence & snapshots

Persisting every Yjs update forever would make history grow without bound, so the project uses snapshot-based persistence:

- The Yjs state is persisted as a snapshot periodically and when the last editor disconnects.
- After edits settle, the frontend checkpoints the current Tiptap JSON to the Go document row. This keeps document reads and version history current, and `collabVersion` advances through the OCC check.
- **Save Version** flushes the latest checkpoint before creating the history snapshot.

The document body lives in Yjs; the Go backend owns metadata and version management.

### Concurrency control

Yjs handles concurrent document-body edits by merging changes automatically. Optimistic concurrency control (OCC) is used for operations that require version consistency:

- Document checkpoint writes.
- Metadata updates.
- Version restoration.

Checkpoint updates include a base version. The Go API checks that version and performs the update atomically, rejecting stale writes. The check and update run as one atomic conditional update.

OCC protects database consistency, while Yjs handles real-time collaborative editing.

### 📝 Versioning

Each saved version creates an immutable history entry. Restoring an older version creates a *new* version rather than overwriting existing history.
```
v1 → Initial document
v2 → Edit
v3 → Edit
v4 → Restore v2
```

The document update and the version row are written in a single transaction, so they either both succeed or both roll back.

## ✨ API Overview

| Area | Operations |
| --- | --- |
| Auth | Register, Login |
| Documents | Create, Get, Update content, Update metadata, Delete |
| Members | Add, List, Update Role, Remove |
| Invitations | Create, Accept, Decline, Get |
| Versions | Save, Get, Restore |
| Dashboard | `GET /dashboard` |
| Collaboration | WebSocket (Hocuspocus), internal authorization endpoint |

`GET /dashboard` returns documents you own, recently updated documents you can access, documents shared with you, and pending invitations.

## 💻 Getting Started

### Prerequisites
Go, Node.js and npm, PostgreSQL, Git and [Atlas](https://atlasgo.io/).

### 1. Clone the repository

```bash
git clone <repository-url>
cd <repository-folder>
```

### 2. Configure environment variables

Create the required `.env` files for the Go backend, frontend, and collaboration server. **Never commit `.env` files or secrets.**

Configure the necessary values, including:

- PostgreSQL connection details
- JWT signing secret
- Go API URL
- Collaboration server URL
- Frontend API URL
<!-- 
| Variable | Used by | Description | Default |
|---|---|---|---|
| `DATABASE_URL` | Go API, collab server | PostgreSQL connection string | — |
| `SECRET_KEY` | Go API, collab server | JWT secret (must be identical in both) | — |
| `GO_API_URL` | Collab server | Go API base URL, e.g. `http://localhost:8080` | — |
| `PORT` | Collab server | Collaboration server port | `1234` |
| `HOST` | Collab server | Bind address | `127.0.0.1` |
| `ACCESS_CHECK_INTERVAL_MS` | Collab server | Re-authorization interval | `5000` |
| `NEXT_PUBLIC_COLLAB_URL` | Frontend | Collab WebSocket URL, e.g. `ws://localhost:1234` | — |

The frontend also needs the Go API URL. 

Refer to the respective `.env.example` files for the required variables.
-->

### 3. Set up the database

Create a PostgreSQL database and configure its connection details.

Run the database migrations using Atlas.

### 4. Start the services

```bash
# Go API
cd backend
go run ./cmd/server

# Collaboration server
cd collaboration-server
npm install
npm run dev

# Frontend
cd frontend
npm install
npm run dev
```


### 5. Open the application

Visit:

```text
http://localhost:3000
```

Register an account, create a document, and invite other users to collaborate in real time.

### Deployment note

If the browser runs on a different machine, bind Hocuspocus to a reachable interface and set `NEXT_PUBLIC_COLLAB_URL` to a public `wss://` URL.

<!-- ## Testing

```bash
go test ./... -race -cover
```

Load and correctness test scripts live in `tests/` (see [Test Results](#test-results)). -->

<!-- ### Test Results -->
<!-- 
> Fill this in after running the tests, including the environment.

| Test | Setup | Result |
|---|---|---|
| Concurrent editors on one document | N clients, X edits/sec | p50 / p95 update latency: _TBD_ |
| CRDT convergence | N randomized sessions (including offline edits) | Divergent documents: _TBD_ |
| OCC under contention | N simultaneous writes, same base version | 1 success, N−1 conflicts: _TBD_ |
| Access revocation | Member removed while connected | Time to disconnect: _TBD_ |
| REST API | k6, N virtual users | Requests/sec, p95: _TBD_ |

**Test environment:** _CPU, RAM, OS, Docker resource limits, load generator location_ -->

## ✨ Current Scope

Yjs and Hocuspocus handle live collaborative editing. Go remains responsible for authentication, document permissions, metadata, and transactional version history.
