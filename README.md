# Forum Monitor AI Agent

Automated AI-powered monitoring system for tugbbs.com/forums that detects and summarizes technical issues.

## Features

- 🤖 AI-powered issue detection using Claude
- ⏰ Automatic monitoring at configurable intervals
- 💾 Persistent storage with MongoDB
- 🎨 Modern React UI
- 🐳 Docker deployment ready

## Quick Start

### Prerequisites

- Docker Desktop installed
- 8GB RAM minimum

### Deployment

1. Clone this repository
2. Run: `docker-compose up -d`
3. Open: http://localhost

## Usage

1. Click "Start Monitoring" to begin automatic checks
2. Set check interval (1-30 minutes)
3. View detected technical issues in real-time
4. Click "Check Forum Now" for manual scans

## Deployment Options

### DigitalOcean
- Create $6/month droplet
- Install Docker
- Clone repo and run `docker-compose up -d`

### AWS EC2
- Launch t2.micro instance
- Install Docker
- Run `docker-compose up -d`

### Railway / Render
- Push to GitHub
- Connect repository
- Auto-deploys

## Architecture

- **Frontend**: React + Vite + TailwindCSS
- **Backend**: Node.js + Express
- **Database**: MongoDB
- **AI**: Claude Sonnet 4

## Support

For issues, contact abhay.dronavalli@gmail.com