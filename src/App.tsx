import React, { useState } from 'react';
import { Layout, type NavTab } from './components/Layout';
import { LoginView } from './components/LoginView';
import { ToastContainer } from './components/Toast';
import { AppProvider, useApp } from './context/AppContext';
import { AttendanceView } from './views/AttendanceView';
import { HolidayView } from './views/HolidayView';
import { LeaveView } from './views/LeaveView';
import { OverviewView } from './views/OverviewView';
import { PayrollView } from './views/PayrollView';
import { StaffView } from './views/StaffView';

const AuthenticatedShell: React.FC<{ isAdmin: boolean }> = ({ isAdmin }) => {
  const [activeTab, setActiveTab] = useState<NavTab>('overview');

  return (
    <Layout activeTab={activeTab} onTabChange={setActiveTab}>
      {activeTab === 'overview' && <OverviewView onNavigate={setActiveTab} />}
      {activeTab === 'attendance' && <AttendanceView />}
      {activeTab === 'leave' && <LeaveView />}
      {activeTab === 'holidays' && <HolidayView />}
      {activeTab === 'staff' &&
        (isAdmin ? (
          <StaffView />
        ) : (
          <OverviewView onNavigate={setActiveTab} />
        ))}
      {activeTab === 'payroll' && <PayrollView />}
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
