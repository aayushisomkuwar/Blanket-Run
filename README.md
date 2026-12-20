# 🧣 Blanket Run

### Turning winter donations into warmth, one delivery at a time.

**Blanket Run** is a cloud-powered winter donation coordination platform designed to connect donation collection centres, shelters, and volunteers. It helps coordinate donated blankets, winter clothing, and essential supplies so that resources can reach the communities that need them.

🔗 **Live Application:** [https://blanket-run-rho.vercel.app](https://blanket-run-rho.vercel.app)

🎥 **Demo Video:** https://youtu.be/5nvYQhDmZNE

Kindly read the Blanket_Run_Implementation_Writeup(1).pdf

---

## The Problem

During winter, individuals and organisations donate blankets, jackets, and other essential supplies to help people in need. However, coordinating these donations can be challenging.

Collection centres may have available inventory while shelters struggle to communicate their requirements. Volunteers may not know which donations need to be collected or where they should be delivered.

Without a centralised coordination system, this can lead to:

- Donations being difficult to track.
- Mismatches between available supplies and shelter requirements.
- Inefficient volunteer coordination.
- Duplicate pickup claims.
- Limited visibility into the overall impact of donation efforts.

## Our Solution

Blanket Run provides a centralised platform where collection centres, shelters, and volunteers can coordinate winter donations.

The platform aims to make the donation process more organised, transparent, and efficient by connecting inventory, shelter requirements, pickup coordination, and delivery tracking in one system.

## Key Features

### 1. Role-based User Authentication
- Separate user roles for collection centres, shelters, and volunteers.
- User registration and login.
- Secure authentication using Amazon Cognito.

### 2. Donation Inventory Management
- Collection centres can add donated items.
- Record donation quantities and relevant details.
- Maintain a centralised inventory of available supplies.

### 3. Shelter Requirements
- Shelters can communicate their requirements.
- Track requested quantities and fulfilment progress.

### 4. Volunteer Coordination
- Volunteers can discover available pickup opportunities.
- Pickup claims and delivery coordination are supported by dedicated backend services.
- The system is designed to prevent multiple volunteers from claiming the same pickup.

### 5. Delivery Tracking and Impact
- Track the progress of donations through delivery stages.
- Provide dashboard statistics and impact analytics to improve visibility into donation distribution.

---

## Technology Stack

| Component | Technologies |
|---|---|
| Frontend | React 19, TypeScript |
| Build Tool | Vite |
| Styling | Tailwind CSS |
| Backend | Python, AWS Lambda |
| API | Amazon API Gateway (REST API) |
| Authentication | Amazon Cognito |
| Database | Amazon DynamoDB |
| Hosting | Vercel |
| Version Control | Git, GitHub |

## AWS Architecture

AWS powers the backend infrastructure of Blanket Run.

The frontend, hosted on Vercel, communicates with AWS through Amazon API Gateway. API requests are routed to dedicated AWS Lambda functions, which handle application logic and interact with DynamoDB and Cognito.

### AWS Services Used

**Amazon API Gateway**
- Provides the REST API endpoints connecting the frontend and backend.
- Routes requests to the appropriate Lambda functions.

**AWS Lambda**
- Runs the backend application logic without requiring server management.
- Uses separate functions for authentication, inventory, shelter requests, allocations, pickups, deliveries, and dashboard operations.

**Amazon DynamoDB**
- Stores application data using five dedicated tables:
  - `BR-Users`
  - `BR-Inventory`
  - `BR-Requests`
  - `BR-Pickups`
  - `BR-Deliveries`

**Amazon Cognito**
- Handles user authentication and identity management.
- Supports the platform's three user roles.

**AWS IAM**
- Provides role-based permissions to Lambda functions, restricting access to the AWS resources they need.

### Architecture Overview

```text
                 USERS
                   |
                   v
           VERCEL FRONTEND
             React + Vite
                   |
                   v
          AMAZON API GATEWAY
             REST API
                   |
          -------------------
          |        |        |
          v        v        v
       AUTH     INVENTORY  REQUESTS
       LAMBDA    LAMBDA    LAMBDA
          |        |        |
          ---------+--------
                   |
                   v
             DYNAMODB
          Five Application Tables

       Additional Lambda Services:
       - Allocations
       - Pickups
       - Deliveries
       - Dashboard & Analytics

       Amazon Cognito:
       User Authentication

       AWS IAM:
       Resource Permissions
```

### Handling Concurrent Pickup Claims

A key challenge in donation coordination is ensuring that the same donation bundle is not assigned to multiple volunteers.

Blanket Run's backend uses DynamoDB transactional operations for allocation and pickup-related workflows. These operations are designed to maintain data consistency when multiple requests attempt to update shared resources.

---

## Running the Project Locally

### Prerequisites

- Node.js and npm
- Python
- Git

### 1. Clone the repository

```bash
git clone YOUR_PUBLIC_GITHUB_REPOSITORY_URL
cd Blanket-Run
```

### 2. Install frontend dependencies

```bash
cd frontend
npm install
```

### 3. Configure environment variables

Create a `.env.local` file inside the `frontend` directory:

```env
VITE_API_BASE_URL=YOUR_AWS_API_GATEWAY_URL
VITE_AUTH_MODE=cognito
VITE_DATA_MODE=api
```

### 4. Start the development server

```bash
npm run dev
```

Open the local URL provided by Vite.

---

## Project Structure

```text
Blanket-Run/
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── .gitignore
│
├── aws-backend/
│   └── backend-package/
│       ├── common/
│       ├── br-auth/
│       ├── br-inventory/
│       ├── br-requests/
│       ├── br-allocations/
│       ├── br-pickups/
│       ├── br-deliveries/
│       ├── br-dashboard/
│       ├── deploy.sh
│       └── apigw.sh
│
└── README.md
```

---

## Demo

The project demonstration covers the core user journey, including:

1. Accessing the Blanket Run platform.
2. Registering and logging into the application.
3. Accessing the collection-centre dashboard.
4. Adding a donation to the inventory.
5. Exploring the donation coordination workflow.

🎥 **Watch the demonstration:** *Add YouTube video link here.*

---

## Our Vision

Blanket Run aims to make community-driven donation efforts more coordinated and accessible.

By bringing collection centres, shelters, and volunteers onto a shared platform, we hope to reduce coordination gaps and help donated essentials reach the people who need them most.

**Because a donated blanket should become someone's warmth, not remain an untracked item in inventory.**

---

*Built with the goal of making winter donation coordination smarter, more transparent, and more impactful.*
