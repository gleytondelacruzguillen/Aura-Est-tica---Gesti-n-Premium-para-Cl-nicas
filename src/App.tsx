import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Calendar, 
  FileText, 
  CreditCard, 
  BarChart3, 
  Settings, 
  Plus, 
  Search, 
  Bell, 
  Menu, 
  X, 
  LogOut, 
  User,
  Sparkles,
  ClipboardList,
  History,
  CheckCircle2,
  Clock,
  AlertCircle,
  TrendingUp,
  DollarSign,
  Briefcase,
  Moon,
  Sun,
  ShieldCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { auth, db } from './firebase';
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut } from 'firebase/auth';
import { collection, onSnapshot, query, orderBy, addDoc, serverTimestamp, doc, updateDoc, getDoc, where } from 'firebase/firestore';
import { Client, Service, Appointment, Quote, Invoice, SessionRecord, SystemNotification, ClinicConfig, UserProfile, Clinic } from './types';

// Error handling utility
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
}

// Components
import ClientsView from './components/ClientsView';
import ServicesView from './components/ServicesView';
import AgendaView from './components/AgendaView';
import QuotesView from './components/QuotesView';
import InvoicesView from './components/InvoicesView';
import ReportsView from './components/ReportsView';
import DashboardView from './components/DashboardView';
import NotificationsView from './components/NotificationsView';
import SettingsView from './components/SettingsView';
import AuthView from './components/AuthView';
import SuperAdminView from './components/SuperAdminView';

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [clinic, setClinic] = useState<Clinic | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Data states
  const [clients, setClients] = useState<Client[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [notifications, setNotifications] = useState<SystemNotification[]>([]);
  const [clinicConfig, setClinicConfig] = useState<ClinicConfig>({
    name: 'Aura Estética',
    logoUrl: '',
    updatedAt: null
  });
  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('theme') === 'dark' || 
        (!localStorage.getItem('theme') && window.matchMedia('(prefers-color-scheme: dark)').matches);
    }
    return false;
  });

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (!u) {
        setUserProfile(null);
        setClinic(null);
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;

    // Listen to User Profile
    const unsubProfile = onSnapshot(doc(db, 'users', user.uid), async (snap) => {
      if (snap.exists()) {
        const profile = { uid: snap.id, ...snap.data() } as UserProfile;
        setUserProfile(profile);
        
        if (profile.clinicId !== 'system') {
          const clinicSnap = await getDoc(doc(db, 'clinics', profile.clinicId));
          if (clinicSnap.exists()) {
            setClinic({ id: clinicSnap.id, ...clinicSnap.data() } as Clinic);
          }
        }
        setLoading(false);
      } else {
        // Profile doesn't exist yet (AuthView will handle creation)
        setLoading(false);
      }
    }, (err) => {
      console.error("Profile listener error", err);
      setLoading(false);
    });

    return () => unsubProfile();
  }, [user]);

  useEffect(() => {
    if (!user || !userProfile) return;

    // Super Admin doesn't need to load clinic data
    if (userProfile.role === 'superadmin') {
      setActiveTab('superadmin');
      return;
    }

    const clinicId = userProfile.clinicId;

    const unsubClients = onSnapshot(
      query(collection(db, 'clients'), where('clinicId', '==', clinicId), orderBy('createdAt', 'desc')), 
      (snap) => setClients(snap.docs.map(d => ({ id: d.id, ...d.data() } as Client))),
      (err) => handleFirestoreError(err, OperationType.LIST, 'clients')
    );
    const unsubServices = onSnapshot(
      query(collection(db, 'services'), where('clinicId', '==', clinicId), orderBy('createdAt', 'desc')), 
      (snap) => setServices(snap.docs.map(d => ({ id: d.id, ...d.data() } as Service))),
      (err) => handleFirestoreError(err, OperationType.LIST, 'services')
    );
    const unsubAppointments = onSnapshot(
      query(collection(db, 'appointments'), where('clinicId', '==', clinicId), orderBy('date', 'asc')), 
      (snap) => setAppointments(snap.docs.map(d => ({ id: d.id, ...d.data() } as Appointment))),
      (err) => handleFirestoreError(err, OperationType.LIST, 'appointments')
    );
    const unsubQuotes = onSnapshot(
      query(collection(db, 'quotes'), where('clinicId', '==', clinicId), orderBy('createdAt', 'desc')), 
      (snap) => setQuotes(snap.docs.map(d => ({ id: d.id, ...d.data() } as Quote))),
      (err) => handleFirestoreError(err, OperationType.LIST, 'quotes')
    );
    const unsubInvoices = onSnapshot(
      query(collection(db, 'invoices'), where('clinicId', '==', clinicId), orderBy('createdAt', 'desc')), 
      (snap) => setInvoices(snap.docs.map(d => ({ id: d.id, ...d.data() } as Invoice))),
      (err) => handleFirestoreError(err, OperationType.LIST, 'invoices')
    );
    const unsubSessions = onSnapshot(
      query(collection(db, 'sessions'), where('clinicId', '==', clinicId), orderBy('createdAt', 'desc')), 
      (snap) => setSessions(snap.docs.map(d => ({ id: d.id, ...d.data() } as SessionRecord))),
      (err) => handleFirestoreError(err, OperationType.LIST, 'sessions')
    );
    const unsubNotifications = onSnapshot(
      query(collection(db, 'notifications'), where('clinicId', '==', clinicId), orderBy('createdAt', 'desc')), 
      (snap) => setNotifications(snap.docs.map(d => ({ id: d.id, ...d.data() } as SystemNotification))),
      (err) => handleFirestoreError(err, OperationType.LIST, 'notifications')
    );

    const unsubConfig = onSnapshot(
      doc(db, 'settings', `config_${clinicId}`),
      (snap) => {
        if (snap.exists()) {
          setClinicConfig(snap.data() as ClinicConfig);
        }
      }
    );

    return () => {
      unsubClients();
      unsubServices();
      unsubAppointments();
      unsubQuotes();
      unsubInvoices();
      unsubSessions();
      unsubNotifications();
      unsubConfig();
    };
  }, [user, userProfile]);

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Login error", error);
    }
  };

  const handleLogout = () => signOut(auth);

  // Ensure activeTab is valid for the current role
  useEffect(() => {
    if (userProfile) {
      const currentTabs = userProfile.role === 'superadmin' ? [
        { id: 'superadmin' },
        { id: 'settings' },
      ] : [
        { id: 'dashboard' },
        { id: 'agenda' },
        { id: 'clients' },
        { id: 'services' },
        { id: 'quotes' },
        { id: 'invoices' },
        { id: 'notifications' },
        { id: 'reports' },
        { id: 'settings' },
      ];
      
      const isValidTab = currentTabs.some(t => t.id === activeTab);
      if (!isValidTab) {
        setActiveTab(userProfile.role === 'superadmin' ? 'superadmin' : 'dashboard');
      }
    }
  }, [userProfile?.role, activeTab]);

  if (loading) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-clinic-beige dark:bg-[#121212] transition-colors duration-300">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
          className="w-12 h-12 border-4 border-clinic-gold border-t-transparent rounded-full"
        />
      </div>
    );
  }

  if (!user || !userProfile) {
    return <AuthView onAuthComplete={() => {}} />;
  }

  if (userProfile.clinicId !== 'system' && clinic?.status === 'pending') {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-clinic-beige dark:bg-[#121212] p-4 text-center space-y-6">
        <div className="w-20 h-20 bg-amber-100 rounded-full flex items-center justify-center">
          <Clock className="w-10 h-10 text-amber-600" />
        </div>
        <div className="space-y-2 max-w-md">
          <h1 className="text-2xl font-bold text-clinic-dark dark:text-white">Cuenta Pendiente de Activación</h1>
          <p className="text-gray-500 dark:text-gray-400">
            Tu clínica <strong>{clinic.name}</strong> ha sido registrada con éxito. Un administrador revisará y activará tu cuenta pronto.
          </p>
        </div>
        <button 
          onClick={handleLogout}
          className="text-clinic-gold font-bold hover:underline"
        >
          Cerrar Sesión
        </button>
      </div>
    );
  }

  if (userProfile.clinicId !== 'system' && clinic?.status === 'suspended') {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-clinic-beige dark:bg-[#121212] p-4 text-center space-y-6">
        <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center">
          <AlertCircle className="w-10 h-10 text-red-600" />
        </div>
        <div className="space-y-2 max-w-md">
          <h1 className="text-2xl font-bold text-clinic-dark dark:text-white">Cuenta Suspendida</h1>
          <p className="text-gray-500 dark:text-gray-400">
            El acceso a la clínica <strong>{clinic.name}</strong> ha sido suspendido. Por favor, contacta con soporte.
          </p>
        </div>
        <button 
          onClick={handleLogout}
          className="text-clinic-gold font-bold hover:underline"
        >
          Cerrar Sesión
        </button>
      </div>
    );
  }

  const unreadNotifications = notifications.filter(n => !n.read).length;

  const tabs = userProfile.role === 'superadmin' ? [
    { id: 'superadmin', label: 'Super Admin', icon: ShieldCheck },
    { id: 'settings', label: 'Configuración', icon: Settings },
  ] : [
    { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
    { id: 'agenda', label: 'Agenda', icon: Calendar },
    { id: 'clients', label: 'Clientes', icon: Users },
    { id: 'services', label: 'Servicios', icon: Briefcase },
    { id: 'quotes', label: 'Cotizaciones', icon: FileText },
    { id: 'invoices', label: 'Facturación', icon: CreditCard },
    { id: 'notifications', label: 'Alertas', icon: Bell, badge: unreadNotifications },
    { id: 'reports', label: 'Reportes', icon: TrendingUp },
    { id: 'settings', label: 'Configuración', icon: Settings },
  ];

  return (
    <div className="h-screen flex bg-clinic-beige dark:bg-[#121212] overflow-hidden transition-colors duration-300">
      {/* Sidebar */}
      <motion.aside 
        initial={false}
        animate={{ width: isSidebarOpen ? 260 : 80 }}
        className="bg-white dark:bg-[#1E1E1E] border-r border-gray-200 dark:border-white/5 flex flex-col z-20 transition-colors duration-300"
      >
        <div className="p-6 flex items-center gap-3">
          <div className="w-10 h-10 bg-clinic-gold rounded-lg flex items-center justify-center shrink-0 overflow-hidden">
            {userProfile.role !== 'superadmin' && clinicConfig.logoUrl ? (
              <img src={clinicConfig.logoUrl} alt="Logo" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              <Sparkles className="text-white w-6 h-6" />
            )}
          </div>
          {isSidebarOpen && (
            <motion.span 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="font-serif text-xl font-bold text-clinic-dark dark:text-white truncate"
            >
              {userProfile.role === 'superadmin' ? 'Aura SaaS Admin' : clinicConfig.name}
            </motion.span>
          )}
        </div>

        <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 ${
                activeTab === tab.id 
                  ? 'bg-clinic-gold text-white shadow-md shadow-clinic-gold/20' 
                  : 'text-gray-500 dark:text-gray-400 hover:bg-clinic-beige dark:hover:bg-white/5 hover:text-clinic-gold'
              }`}
            >
              <tab.icon className="w-5 h-5 shrink-0" />
              {isSidebarOpen && <span className="font-medium">{tab.label}</span>}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-gray-100 dark:border-white/5">
          <button 
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
          >
            <LogOut className="w-5 h-5 shrink-0" />
            {isSidebarOpen && <span className="font-medium">Cerrar Sesión</span>}
          </button>
        </div>
      </motion.aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden relative dark:bg-[#121212] transition-colors duration-300">
        {/* Header */}
        <header className="h-16 bg-white/50 dark:bg-[#1E1E1E]/50 backdrop-blur-sm border-bottom border-gray-200 dark:border-white/5 px-6 flex items-center justify-between shrink-0 transition-colors duration-300">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="p-2 hover:bg-gray-100 dark:hover:bg-white/5 rounded-lg text-gray-500 dark:text-gray-400"
            >
              {isSidebarOpen ? <Menu className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <h2 className="text-lg font-medium text-clinic-dark dark:text-white capitalize">
              {tabs.find(t => t.id === activeTab)?.label}
            </h2>
          </div>

          <div className="flex items-center gap-4">
            <div className="relative hidden md:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input 
                type="text" 
                placeholder="Buscar..." 
                className="pl-10 pr-4 py-2 bg-white dark:bg-[#2C2C2C] border border-gray-200 dark:border-white/5 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-clinic-gold/20 w-64 dark:text-white"
              />
            </div>
            
            <button 
              onClick={() => setIsDarkMode(!isDarkMode)}
              className="p-2 hover:bg-gray-100 dark:hover:bg-white/5 rounded-full text-gray-500 dark:text-gray-400 transition-colors"
            >
              {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            <button 
              onClick={() => setActiveTab('notifications')}
              className="p-2 hover:bg-gray-100 dark:hover:bg-white/5 rounded-full relative text-gray-500 dark:text-gray-400"
            >
              <Bell className="w-5 h-5" />
              {unreadNotifications > 0 && (
                <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white dark:border-[#1E1E1E]"></span>
              )}
            </button>
            <div className="flex items-center gap-3 pl-4 border-l border-gray-200 dark:border-white/5">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-medium text-clinic-dark dark:text-white">{user.displayName}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 capitalize">{userProfile.role}</p>
              </div>
              <img 
                src={user.photoURL} 
                alt="Profile" 
                className="w-9 h-9 rounded-full border-2 border-clinic-gold/20"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>
        </header>

        {/* View Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="max-w-7xl mx-auto"
            >
              {activeTab === 'dashboard' && userProfile.role !== 'superadmin' && (
                <DashboardView 
                  clients={clients} 
                  appointments={appointments} 
                  quotes={quotes} 
                  invoices={invoices} 
                  setActiveTab={setActiveTab}
                  isDarkMode={isDarkMode}
                />
              )}
              {activeTab === 'superadmin' && userProfile.role === 'superadmin' && <SuperAdminView />}
              {activeTab === 'clients' && userProfile.role !== 'superadmin' && <ClientsView clients={clients} appointments={appointments} sessions={sessions} clinicId={userProfile.clinicId} />}
              {activeTab === 'services' && userProfile.role !== 'superadmin' && <ServicesView services={services} clinicId={userProfile.clinicId} />}
              {activeTab === 'agenda' && userProfile.role !== 'superadmin' && <AgendaView appointments={appointments} clients={clients} services={services} clinicId={userProfile.clinicId} />}
              {activeTab === 'quotes' && userProfile.role !== 'superadmin' && <QuotesView quotes={quotes} clients={clients} services={services} clinicName={clinicConfig.name} clinicId={userProfile.clinicId} />}
              {activeTab === 'invoices' && userProfile.role !== 'superadmin' && <InvoicesView invoices={invoices} clients={clients} services={services} clinicName={clinicConfig.name} clinicId={userProfile.clinicId} />}
              {activeTab === 'reports' && userProfile.role !== 'superadmin' && <ReportsView invoices={invoices} quotes={quotes} services={services} isDarkMode={isDarkMode} clinicId={userProfile.clinicId} />}
              {activeTab === 'notifications' && userProfile.role !== 'superadmin' && <NotificationsView notifications={notifications} clinicId={userProfile.clinicId} />}
              {activeTab === 'settings' && <SettingsView isDarkMode={isDarkMode} setIsDarkMode={setIsDarkMode} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
