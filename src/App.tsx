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
  payrollMonth?: string;
}

export interface NavContext extends NavOptions {
  nonce: number;
}

const AuthenticatedShell: React.FC<{ isAdmin: boolean }> = ({ isAdmin }) => {
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [navContext, setNavContext] = useState<NavContext | null>(null);

  const handleNavigate = (tab: NavTab, options?: NavOptions) => {
    setActiveTab(tab);
    setNavContext(options ? { ...options, nonce: Date.now() } : null);
  };

  return (
    <Layout activeTab={activeTab} onTabChange={(tab) => handleNavigate(tab)}>
      {activeTab === 'overview' && <OverviewView onNavigate={handleNavigate} />}
      {activeTab === 'attendance' && (
        <AttendanceView key={navContext?.nonce ?? 'default'} navContext={navContext} />
      )}
      {activeTab === 'leave' && (
        <LeaveView key={navContext?.nonce ?? 'default'} navContext={navContext} />
      )}
      {activeTab === 'holidays' && <HolidayView />}
      {activeTab === 'staff' &&
        (isAdmin ? (
          <StaffView />
        ) : (
          <OverviewView onNavigate={handleNavigate} />
        ))}
      {activeTab === 'payroll' && (
        <PayrollView key={navContext?.nonce ?? 'default'} navContext={navContext} />
      )}
    </Layout>
  );
};

const AppShell: React.FC = () => {
  const { currentUser } = useApp();

  if (!currentUser) {
    return <LoginView />;
  }

  return (
    <AuthenticatedShell
      key={`${currentUser.id}-${currentUser.role}`}
      isAdmin={currentUser.role === 'admin'}
    />
  );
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
