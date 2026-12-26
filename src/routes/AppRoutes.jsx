import React, { lazy, Suspense, useEffect, useState } from 'react';
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import AdminOnly from '../components/AdminOnly';
import PageLoading from '../components/PageLoading';
import ProtectedRoute from '../components/ProtectedRoute';
import { useAuth } from '../context/AuthContext';
import { Login } from '../features/auth';
import { Dashboard } from '../features/dashboard';

/** A page fetched when it is opened, or in advance with .load(): it then shows at once. */
const later = (fetchPage) => {
  let ready = null;
  const load = () => fetchPage().then((page) => { ready = page; return { default: page }; });
  const Lazy = lazy(load);
  const Page = () => {
    const [Shown] = useState(() => ready || Lazy); // never changes while the page is open
    return <Shown />;
  };
  Page.load = load;
  return Page;
};

const Reservations = later(() => import('../features/reservations').then((m) => m.Reservations));
const Rooms = later(() => import('../features/rooms').then((m) => m.Rooms));
const RoomTypes = later(() => import('../features/room-types').then((m) => m.RoomTypes));
const Guests = later(() => import('../features/guests').then((m) => m.Guests));
const Messages = later(() => import('../features/messages').then((m) => m.Messages));
const Reports = later(() => import('../features/reports').then((m) => m.Reports));
const Staff = later(() => import('../features/staff').then((m) => m.Staff));
const Settings = later(() => import('../features/settings').then((m) => m.Settings));
const Account = later(() => import('../features/account').then((m) => m.Account));

// Fetched quietly after sign-in
const FOR_ALL = [Reservations, Rooms, Guests, Messages, Account];
const FOR_ADMINS = [...FOR_ALL, RoomTypes, Staff, Reports, Settings];

const NotFound = () => (
  <div className="screen-message">
    <h1>Page introuvable</h1>
    <p>Cette adresse ne correspond à aucune page.</p>
    <Link to="/">Retour au tableau de bord</Link>
  </div>
);

const signedIn = (element) => <ProtectedRoute>{element}</ProtectedRoute>;
const adminOnly = (element) => signedIn(<AdminOnly>{element}</AdminOnly>);

export default function AppRoutes() {
  const { user } = useAuth();
  const role = user?.role;

  useEffect(() => {
    if (!role) return undefined;
    const timer = setTimeout(async () => {
      for (const Page of role === 'ADMIN' ? FOR_ADMINS : FOR_ALL) {
        // One at a time; a failure is tried again when the page is opened
        await Page.load().catch(() => {});
      }
    }, 3000);
    return () => clearTimeout(timer);
  }, [role]);

  return (
    <Suspense fallback={<PageLoading />}>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route path="/" element={signedIn(<Dashboard />)} />
        <Route path="/reservations" element={signedIn(<Reservations />)} />
        <Route path="/rooms" element={signedIn(<Rooms />)} />
        <Route path="/room-types" element={adminOnly(<RoomTypes />)} />
        <Route path="/guests" element={signedIn(<Guests />)} />
        <Route path="/messages" element={signedIn(<Messages />)} />
        <Route path="/reports" element={adminOnly(<Reports />)} />
        <Route path="/staff" element={adminOnly(<Staff />)} />
        <Route path="/settings" element={adminOnly(<Settings />)} />
        <Route path="/account" element={signedIn(<Account />)} />
        <Route path="/health" element={<div>Health Check OK</div>} />

        {/* Older addresses */}
        <Route path="/signup" element={<Navigate to="/login" replace />} />
        <Route path="/forgot-password" element={<Navigate to="/login" replace />} />
        <Route path="/dashboard" element={<Navigate to="/" replace />} />
        <Route path="/bookings" element={<Navigate to="/reservations" replace />} />

        <Route path="*" element={signedIn(<NotFound />)} />
      </Routes>
    </Suspense>
  );
}
