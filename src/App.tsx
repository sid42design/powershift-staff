import React, { useState } from 'react';
import { Layout, type NavTab } from './components/Layout';
import { LoginView } from './components/LoginView';
import { ToastContainer } from './components/Toast';
import { AppProvider, useApp } from './context/AppContext';
import type { LeaveStatus } from './types';
import { AttendanceView } from './views/AttendanceView';
import { HolidayView } from './views/HolidayView';
import { LeaveView } from './views/LeaveView';
import { OverviewView } from './views/OverviewView';
import { PayrollView } from './views/PayrollView';
import { StaffView } from './views/StaffView';

export interface NavOptions {
  leaveTab?: 'requests' | 'balances';
  leaveStatus?: 'ALL' | LeaveStatus;
  attendanceEmployeeId?: string;
  attendanceTab?: 'table' | 'calendar' | 'requests';
  payrollMonth?: string;
}

export interface NavContext extends NavOptions {
  nonce: number;
}

const AuthenticatedShell: React.FC<{ isAdmin: boolean }> = ({ isAdmin }) => {
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [navContext, setNavContext] = useState<NavContext | null>(null);

  const safeTab: NavTab = !isAdmin && activeTab === 'staff' ? 'overview' : activeTab;
  const viewKey = `${isAdmin ? 'admin' : 'staff'}-${navContext?.nonce ?? 'default'}`;

  const handleNavigate = (tab: NavTab, options?: NavOptions) => {
    setActiveTab(tab);
    setNavContext(options ? { ...options, nonce: Date.now() } : null);
  };

  return (
    <Layout activeTab={safeTab} onTabChange={(tab) => handleNavigate(tab)}>
      {safeTab === 'overview' && <OverviewView onNavigate={handleNavigate} />}
      {safeTab === 'attendance' && (
        <AttendanceView key={viewKey} navContext={navContext} />
      )}
      {safeTab === 'leave' && <LeaveView key={viewKey} navContext={navContext} />}
      {safeTab === 'holidays' && <HolidayView />}
      {safeTab === 'staff' &&
        (isAdmin ? (
          <StaffView />
        ) : (
          <OverviewView onNavigate={handleNavigate} />
        ))}
      {safeTab === 'payroll' && <PayrollView key={viewKey} navContext={navContext} />}
    </Layout>
  );
};

const AppShell: React.FC = () => {
  const { currentUser, isAdminView } = useApp();

  if (!currentUser) {
    return <LoginView />;
  }

  return <AuthenticatedShell key={currentUser.id} isAdmin={isAdminView} />;
};

export function App() {
  return (
    <AppProvider>
      <AppShell />
      <ToastContainer />
    </AppProvider>
  );
}

export default App;
