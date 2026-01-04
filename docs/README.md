# Hotel Admin Platform

A modern, feature-rich hotel management system built with React and Java Spring Boot.

## 🚀 Features

- **Dashboard** - Real-time statistics, occupancy rates, and revenue metrics
- **Reservations** - Complete booking management with check-in/check-out workflows
- **Rooms** - Room inventory and room type management
- **Guests** - Guest profiles with booking history and payment tracking
- **Staff** - Employee management (Admin only)
- **Reports** - Analytics and business intelligence
- **Help Desk** - FAQ and support system
- **Settings** - System configuration (Admin only)

## 🏗️ Tech Stack

### Frontend
- **React 19** - UI framework
- **React Router** - Navigation
- **Material-UI** - Component library
- **Recharts** - Data visualization
- **Axios** - HTTP client
- **Tailwind CSS** - Utility-first styling

### Backend
- **Java Spring Boot** - REST API
- **PostgreSQL** - Database
- **JWT** - Authentication

## 📁 Project Structure

```
Admin-platform/
├── src/
│   ├── features/              # Feature-based modules
│   │   ├── auth/             # Login, Signup, Password Reset
│   │   ├── dashboard/        # Dashboard with analytics
│   │   ├── reservations/     # Booking management
│   │   ├── rooms/            # Room inventory
│   │   ├── room-types/       # Room type configuration
│   │   ├── guests/           # Guest management
│   │   ├── staff/            # Staff management
│   │   ├── reports/          # Business reports
│   │   ├── helpdesk/         # Support & FAQ
│   │   └── settings/         # System settings
│   │
│   ├── components/           # Shared components
│   │   ├── common/          # Reusable UI components
│   │   └── charts/          # Chart components
│   │
│   ├── api/                 # API service layer
│   ├── hooks/               # Custom React hooks
│   ├── lib/                 # Utility functions
│   ├── store/               # Redux store
│   ├── context/             # React context providers
│   ├── routes/              # Route configuration
│   ├── styles/              # Global styles
│   └── utils/               # Helper utilities
│
├── public/                  # Static assets
├── scripts/                 # Build and test scripts
├── docs/                    # Documentation
└── tests/                   # Test files
```

## 🔧 Installation

### Prerequisites
- Node.js 16+ and npm
- Java 17+
- PostgreSQL 14+

### Frontend Setup

```bash
# Install dependencies
npm install

# Start development server
npm start

# Build for production
npm build
```

The app will run on `http://localhost:3000`

### Backend Setup

See the backend repository for setup instructions. The backend runs on `http://localhost:8080`

## 🔐 Authentication

### Default Accounts

**Admin Account:**
- Username: `admin`
- Email: `admin@hotel.com`
- Password: `admin123`

**Receptionist Account:**
- Username: `reception`
- Email: `reception@hotel.com`
- Password: `admin123`

### Role-Based Access Control

- **Admin**: Full access to all features including staff management, settings, and financial data
- **Receptionist**: Access to operational features (reservations, rooms, guests, reports) without financial data

## 🎨 Features in Detail

### Reservations
- Multi-tab interface (Pending, Arrivals, In-House, Departures, Upcoming, Past, Cancelled)
- Advanced booking workflow with room assignment
- Check-in/Check-out with payment processing
- Payment history and receipt generation
- Real-time status updates

### Dashboard
- Occupancy rate tracking
- Revenue metrics (Admin only)
- Today's schedule
- Quick statistics
- Interactive charts

### Rooms Management
- Room inventory with status tracking
- Room type configuration
- Amenities management
- Real-time availability

### Guest Management
- Guest profiles with contact information
- Booking history
- Payment tracking
- Quick actions menu

## 🧪 Testing

```bash
# Run tests
npm test

# Run tests with coverage
npm test -- --coverage
```

## 📝 Environment Variables

Create a `.env` file in the root directory:

```env
REACT_APP_BACKEND_URL=http://localhost:8080
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is proprietary software.

## 📧 Support

For support, email support@hotel.com or open an issue in the repository.

---

**Note:** This is a production-ready hotel management system. Ensure proper security measures are in place before deploying to production, including changing default passwords and securing API endpoints.
