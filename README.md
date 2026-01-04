# Hotel Admin Platform

A comprehensive hotel management system built with React, featuring room management, reservations, guest tracking, staff management, and financial reporting.

## Features

### 🏨 Room Management
- **Room Types CMS**: Visual content manager with live preview
  - Split-screen editing with real-time BookNow preview
  - Multi-image upload with drag & drop (up to 10 images)
  - Visual amenities editor (no JSON knowledge required)
  - Working "More details" modal preview
  - Exact public website design in preview (WYSIWYG)
  
- **Room Status**: Real-time room availability tracking
- **Dynamic Pricing**: Configurable rates per room type

### 📅 Reservation System
- **Booking Management**: Create, view, edit, and cancel reservations
- **Check-in/Check-out**: Streamlined guest arrival and departure workflows
- **Payment Tracking**: Multiple payment methods with history
- **Tax Calculation**: Dynamic tax system with VAT and city tax support
- **Receipt Generation**: Professional receipts with tax breakdown

### 👥 Guest Management
- **Guest Profiles**: Comprehensive guest information
- **Booking History**: Track all guest reservations
- **Contact Management**: Phone, email, and address tracking

### 👔 Staff Management
- **Role-Based Access Control**: Admin and Receptionist roles
- **Staff Profiles**: Employee information and schedules
- **Permission Management**: Granular access control

### 📊 Reports & Analytics
- **Revenue Metrics**: Daily, weekly, monthly revenue tracking
- **Occupancy Reports**: Room utilization statistics
- **Financial Reports**: Tax breakdown, payment summaries
- **Custom Date Ranges**: Flexible reporting periods

### ⚙️ Settings & Configuration
- **Tax Management**: Configure VAT, city tax, and custom taxes
- **System Settings**: Hotel information and preferences
- **Help Desk**: Support ticket system

## Tech Stack

- **Frontend**: React 19, React Router 7
- **UI Components**: Material-UI (MUI), Tailwind CSS
- **State Management**: React Hooks, Context API
- **Forms**: React Datepicker, React Phone Input
- **Charts**: Recharts
- **HTTP Client**: Axios
- **Notifications**: React Toastify
- **Icons**: React Icons, MUI Icons

## Prerequisites

- Node.js 16+ and npm
- Backend API running on `http://localhost:8080`

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd Admin-platform
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment:
```bash
cp .env.example .env
```

4. Start the development server:
```bash
npm start
```

The application will open at `http://localhost:3000`

## Available Scripts

- `npm start` - Start development server
- `npm run dev` - Start development server (alias)
- `npm run build` - Build for production
- `npm test` - Run tests
- `npm run eject` - Eject from Create React App

## Project Structure

```
Admin-platform/
├── public/              # Static assets
├── src/
│   ├── api/            # API client and endpoints
│   ├── components/     # Shared components
│   ├── features/       # Feature-based modules
│   │   ├── auth/
│   │   ├── dashboard/
│   │   ├── reservations/
│   │   ├── rooms/
│   │   ├── room-types/
│   │   ├── guests/
│   │   ├── staff/
│   │   ├── reports/
│   │   ├── helpdesk/
│   │   └── settings/
│   ├── hooks/          # Custom React hooks
│   ├── lib/            # Utilities and helpers
│   ├── styles/         # Global styles
│   └── index.js        # Entry point
├── tests/              # Test files
├── scripts/            # Build and utility scripts
└── docs/               # Documentation
```

## Key Features in Detail

### Room Content Manager
- **Live Preview**: See changes in real-time as you edit
- **Image Management**: Upload, reorder, and delete room photos
- **Amenities Editor**: Visual tag-based editor for equipment and amenities
- **Responsive Preview**: Test desktop, tablet, and mobile views
- **Modal Preview**: Test "More details" modal before publishing

### Tax System
- **Dynamic Calculation**: Automatic tax calculation on all bookings
- **Multiple Tax Types**: Support for percentage and fixed taxes
- **Tax Breakdown**: Transparent display of all charges
- **Retroactive Protection**: Taxes only apply to new reservations

### Role-Based Dashboards
- **Admin Dashboard**: Full financial metrics and revenue tracking
- **Receptionist Dashboard**: Operational focus without financial data
- **Permission Control**: Feature access based on user role

## API Integration

The platform connects to a Spring Boot backend API. Configure the API URL in `package.json`:

```json
"proxy": "http://localhost:8080"
```

## Default Credentials

- **Admin**: username: `admin`, password: `admin123`
- **Receptionist**: username: `reception`, password: `admin123`

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is proprietary software. All rights reserved.

## Support

For issues and questions, please use the Help Desk feature within the application or contact the development team.

---

Built with ❤️ for modern hotel management
