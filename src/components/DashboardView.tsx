import React from 'react';
import { 
  Users, 
  Calendar, 
  FileText, 
  CreditCard, 
  TrendingUp, 
  ArrowUpRight, 
  ArrowDownRight,
  Clock,
  CheckCircle2,
  AlertCircle,
  Plus,
  MessageCircle,
  Send
} from 'lucide-react';
import { motion } from 'motion/react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { Client, Appointment, Quote, Invoice } from '../types';
import { format, isToday, isAfter, startOfDay, addDays, isSameDay } from 'date-fns';
import { es } from 'date-fns/locale';
import { db } from '../firebase';
import { doc, updateDoc } from 'firebase/firestore';
import { OperationType, handleFirestoreError } from '../App';

interface DashboardProps {
  clients: Client[];
  appointments: Appointment[];
  quotes: Quote[];
  invoices: Invoice[];
  setActiveTab: (tab: string) => void;
  isDarkMode: boolean;
}

export default function DashboardView({ 
  clients, 
  appointments, 
  quotes, 
  invoices, 
  setActiveTab,
  isDarkMode 
}: DashboardProps) {
  const todayAppointments = appointments.filter(a => isToday(new Date(a.date + 'T00:00:00')));
  const tomorrow = addDays(new Date(), 1);
  const tomorrowAppointments = appointments.filter(a => 
    isSameDay(new Date(a.date + 'T00:00:00'), tomorrow) && 
    a.status !== 'cancelled' &&
    !a.reminderSent
  );
  
  const pendingQuotes = quotes.filter(q => q.status === 'pending');
  const totalRevenue = invoices.reduce((acc, inv) => acc + inv.total, 0);
  
  // Calculate conversion rate
  const approvedQuotes = quotes.filter(q => q.status === 'approved' || q.status === 'converted').length;
  const totalQuotes = quotes.length;
  const conversionRate = totalQuotes > 0 ? Math.round((approvedQuotes / totalQuotes) * 100) : 0;

  const stats = [
    { label: 'Ingresos Totales', value: `$${totalRevenue.toLocaleString()}`, icon: TrendingUp, color: 'text-green-600', bg: 'bg-green-50' },
    { label: 'Citas Hoy', value: todayAppointments.length, icon: Calendar, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Cotizaciones Pendientes', value: pendingQuotes.length, icon: FileText, color: 'text-amber-600', bg: 'bg-amber-50' },
    { label: 'Tasa de Conversión', value: `${conversionRate}%`, icon: ArrowUpRight, color: 'text-purple-600', bg: 'bg-purple-50' },
  ];

  const handleSendReminder = async (apt: Appointment) => {
    const client = clients.find(c => c.id === apt.clientId);
    if (!client) return;

    const message = `Hola ${client.name}! 💆‍♀️ Te recordamos tu cita en Aura Estética para mañana ${format(new Date(apt.date + 'T00:00:00'), 'EEEE d', { locale: es })} a las ${apt.time}. ¡Te esperamos!`;
    const url = `https://wa.me/${client.phone.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;
    
    window.open(url, '_blank');
    
    try {
      await updateDoc(doc(db, 'appointments', apt.id), {
        reminderSent: true
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `appointments/${apt.id}`);
    }
  };

  // Dummy data for chart
  const chartData = [
    { name: 'Lun', revenue: 4000 },
    { name: 'Mar', revenue: 3000 },
    { name: 'Mie', revenue: 2000 },
    { name: 'Jue', revenue: 2780 },
    { name: 'Vie', revenue: 1890 },
    { name: 'Sab', revenue: 2390 },
    { name: 'Dom', revenue: 3490 },
  ];

  return (
    <div className="space-y-8">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="bg-white dark:bg-[#1E1E1E] p-6 rounded-2xl border border-gray-100 dark:border-white/5 shadow-sm hover:shadow-md transition-all duration-300"
          >
            <div className="flex items-center justify-between mb-4">
              <div className={`p-3 rounded-xl ${stat.bg} dark:bg-opacity-10`}>
                <stat.icon className={`w-6 h-6 ${stat.color}`} />
              </div>
              <span className="text-xs font-medium text-green-600 bg-green-50 dark:bg-green-500/10 px-2 py-1 rounded-full">+12%</span>
            </div>
            <h3 className="text-gray-500 dark:text-gray-400 text-sm font-medium">{stat.label}</h3>
            <p className="text-2xl font-bold text-clinic-dark dark:text-white mt-1">{stat.value}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Chart */}
        <div className="lg:col-span-2 space-y-8">
          <div className="bg-white dark:bg-[#1E1E1E] p-6 rounded-2xl border border-gray-100 dark:border-white/5 shadow-sm transition-colors duration-300">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-clinic-dark dark:text-white">Resumen de Ingresos</h3>
              <select className="text-sm border border-gray-200 dark:border-white/10 rounded-lg px-3 py-1 bg-white dark:bg-[#2C2C2C] dark:text-white focus:outline-none">
                <option>Últimos 7 días</option>
                <option>Este mes</option>
              </select>
            </div>
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#D4AF37" stopOpacity={0.1}/>
                      <stop offset="95%" stopColor="#D4AF37" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? '#333' : '#f0f0f0'} />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#9ca3af' }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#9ca3af' }} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: isDarkMode ? '#1E1E1E' : '#fff', 
                      borderRadius: '12px', 
                      border: 'none', 
                      boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)',
                      color: isDarkMode ? '#fff' : '#000'
                    }}
                    itemStyle={{ color: isDarkMode ? '#fff' : '#000' }}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#D4AF37" strokeWidth={3} fillOpacity={1} fill="url(#colorRevenue)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Pending Reminders (WhatsApp) */}
          <div className="bg-white dark:bg-[#1E1E1E] p-6 rounded-2xl border border-gray-100 dark:border-white/5 shadow-sm transition-colors duration-300">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <MessageCircle className="w-5 h-5 text-green-600" />
                <h3 className="text-lg font-bold text-clinic-dark dark:text-white">Recordatorios Pendientes (Mañana)</h3>
              </div>
              <span className="text-xs font-bold bg-green-50 dark:bg-green-500/10 text-green-600 px-2 py-1 rounded-full">
                {tomorrowAppointments.length} pendientes
              </span>
            </div>
            
            <div className="space-y-3">
              {tomorrowAppointments.length > 0 ? (
                tomorrowAppointments.map((apt) => {
                  const client = clients.find(c => c.id === apt.clientId);
                  return (
                    <div key={apt.id} className="flex items-center justify-between p-4 bg-clinic-beige/20 dark:bg-white/5 rounded-xl border border-clinic-gold/10 dark:border-white/5">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-white dark:bg-[#2C2C2C] rounded-full flex items-center justify-center font-bold text-clinic-gold border border-clinic-gold/20 dark:border-white/10">
                          {client?.name.charAt(0)}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-clinic-dark dark:text-white">{client?.name}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">{apt.time} • {client?.phone}</p>
                        </div>
                      </div>
                      <button 
                        onClick={() => handleSendReminder(apt)}
                        className="flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded-lg text-xs font-bold hover:bg-green-600 transition-colors shadow-sm"
                      >
                        <Send className="w-3 h-3" /> Enviar Recordatorio
                      </button>
                    </div>
                  );
                })
              ) : (
                <div className="py-8 text-center space-y-2 opacity-40">
                  <CheckCircle2 className="w-10 h-10 text-green-500 mx-auto" />
                  <p className="text-sm text-gray-500 dark:text-gray-400">Todos los recordatorios para mañana han sido enviados</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Upcoming Appointments */}
        <div className="bg-white dark:bg-[#1E1E1E] p-6 rounded-2xl border border-gray-100 dark:border-white/5 shadow-sm flex flex-col transition-colors duration-300">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-bold text-clinic-dark dark:text-white">Próximas Citas Hoy</h3>
            <button 
              onClick={() => setActiveTab('agenda')}
              className="text-xs font-medium text-clinic-gold hover:underline"
            >
              Ver todas
            </button>
          </div>
          <div className="space-y-4 flex-1 overflow-y-auto">
            {todayAppointments.length > 0 ? (
              todayAppointments.map((apt) => {
                const client = clients.find(c => c.id === apt.clientId);
                return (
                  <div key={apt.id} className="flex items-center gap-4 p-3 rounded-xl hover:bg-clinic-beige/50 dark:hover:bg-white/5 transition-colors">
                    <div className="w-10 h-10 bg-clinic-gold/10 rounded-full flex items-center justify-center shrink-0">
                      <Clock className="w-5 h-5 text-clinic-gold" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-clinic-dark dark:text-white truncate">{client?.name || 'Cliente desconocido'}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{apt.time} • {apt.specialist}</p>
                    </div>
                    <div className="shrink-0">
                      <span className="text-[10px] font-bold uppercase px-2 py-1 bg-blue-50 dark:bg-blue-500/10 text-blue-600 rounded-full">
                        {apt.status}
                      </span>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center space-y-2 opacity-50 py-12">
                <Calendar className="w-12 h-12 text-gray-300 dark:text-gray-600" />
                <p className="text-sm text-gray-500 dark:text-gray-400">No hay citas para hoy</p>
              </div>
            )}
          </div>
          <button 
            onClick={() => setActiveTab('agenda')}
            className="mt-6 w-full py-3 bg-clinic-beige dark:bg-white/5 text-clinic-gold rounded-xl font-bold text-sm hover:bg-clinic-gold hover:text-white transition-all flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Nueva Cita
          </button>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <button 
          onClick={() => setActiveTab('clients')}
          className="p-6 bg-white dark:bg-[#1E1E1E] rounded-2xl border border-gray-100 dark:border-white/5 shadow-sm hover:shadow-md transition-all text-left group"
        >
          <div className="w-12 h-12 bg-blue-50 dark:bg-blue-500/10 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <Users className="w-6 h-6 text-blue-600" />
          </div>
          <h4 className="font-bold text-clinic-dark dark:text-white">Registrar Cliente</h4>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Añade un nuevo cliente al sistema</p>
        </button>
        <button 
          onClick={() => setActiveTab('quotes')}
          className="p-6 bg-white dark:bg-[#1E1E1E] rounded-2xl border border-gray-100 dark:border-white/5 shadow-sm hover:shadow-md transition-all text-left group"
        >
          <div className="w-12 h-12 bg-amber-50 dark:bg-amber-500/10 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <FileText className="w-6 h-6 text-amber-600" />
          </div>
          <h4 className="font-bold text-clinic-dark dark:text-white">Crear Cotización</h4>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Genera un presupuesto para un cliente</p>
        </button>
        <button 
          onClick={() => setActiveTab('invoices')}
          className="p-6 bg-white dark:bg-[#1E1E1E] rounded-2xl border border-gray-100 dark:border-white/5 shadow-sm hover:shadow-md transition-all text-left group"
        >
          <div className="w-12 h-12 bg-green-50 dark:bg-green-500/10 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <CreditCard className="w-6 h-6 text-green-600" />
          </div>
          <h4 className="font-bold text-clinic-dark dark:text-white">Nueva Factura</h4>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Registra un pago y genera comprobante</p>
        </button>
      </div>
    </div>
  );
}

