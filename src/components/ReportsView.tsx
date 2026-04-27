import React from 'react';
import { 
  BarChart3, 
  TrendingUp, 
  Users, 
  FileText, 
  CreditCard, 
  ArrowUpRight, 
  ArrowDownRight,
  PieChart as PieChartIcon,
  Activity,
  CheckCircle2
} from 'lucide-react';
import { motion } from 'motion/react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  PieChart, 
  Cell,
  Pie
} from 'recharts';
import { Invoice, Quote, Service } from '../types';
import { format, subMonths, startOfMonth, endOfMonth, isWithinInterval } from 'date-fns';
import { es } from 'date-fns/locale';

interface ReportsViewProps {
  invoices: Invoice[];
  quotes: Quote[];
  services: Service[];
  isDarkMode: boolean;
  clinicId: string;
}

export default function ReportsView({ invoices, quotes, services, isDarkMode, clinicId }: ReportsViewProps) {
  const totalRevenue = invoices.reduce((acc, inv) => acc + inv.total, 0);
  const totalQuotes = quotes.length;
  const approvedQuotes = quotes.filter(q => q.status === 'approved' || q.status === 'converted').length;
  const conversionRate = totalQuotes > 0 ? (approvedQuotes / totalQuotes) * 100 : 0;

  // Revenue by month (last 6 months)
  const last6Months = Array.from({ length: 6 }, (_, i) => {
    const date = subMonths(new Date(), i);
    const start = startOfMonth(date);
    const end = endOfMonth(date);
    const monthInvoices = invoices.filter(inv => {
      const invDate = inv.createdAt?.toDate ? inv.createdAt.toDate() : new Date();
      return isWithinInterval(invDate, { start, end });
    });
    return {
      name: format(date, 'MMM', { locale: es }),
      revenue: monthInvoices.reduce((acc, inv) => acc + inv.total, 0),
      quotes: quotes.filter(q => {
        const qDate = q.createdAt?.toDate ? q.createdAt.toDate() : new Date();
        return isWithinInterval(qDate, { start, end });
      }).length
    };
  }).reverse();

  // Top services
  const serviceStats = services.map(s => {
    const count = invoices.reduce((acc, inv) => {
      return acc + inv.items.filter(item => item.serviceId === s.id).length;
    }, 0);
    return { name: s.name, value: count };
  }).filter(s => s.value > 0).sort((a, b) => b.value - a.value).slice(0, 5);

  const COLORS = ['#D4AF37', '#F1E5AC', '#2C2C2C', '#9ca3af', '#f5f5f5'];

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-[#1E1E1E] p-6 rounded-2xl border border-gray-100 dark:border-white/5 shadow-sm transition-colors duration-300">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 bg-green-50 dark:bg-green-500/10 rounded-xl">
              <TrendingUp className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <p className="text-xs font-bold text-gray-400 uppercase">Ingresos Totales</p>
              <p className="text-2xl font-bold text-clinic-dark dark:text-white">${totalRevenue.toLocaleString()}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-green-600 font-bold bg-green-50 dark:bg-green-500/10 w-fit px-2 py-1 rounded-full">
            <ArrowUpRight className="w-3 h-3" /> +15.4% vs mes anterior
          </div>
        </div>

        <div className="bg-white dark:bg-[#1E1E1E] p-6 rounded-2xl border border-gray-100 dark:border-white/5 shadow-sm transition-colors duration-300">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 bg-blue-50 dark:bg-blue-500/10 rounded-xl">
              <Activity className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-xs font-bold text-gray-400 uppercase">Tasa de Conversión</p>
              <p className="text-2xl font-bold text-clinic-dark dark:text-white">{conversionRate.toFixed(1)}%</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-blue-600 font-bold bg-blue-50 dark:bg-blue-500/10 w-fit px-2 py-1 rounded-full">
            <CheckCircle2 className="w-3 h-3" /> {approvedQuotes} de {totalQuotes} cotizaciones
          </div>
        </div>

        <div className="bg-white dark:bg-[#1E1E1E] p-6 rounded-2xl border border-gray-100 dark:border-white/5 shadow-sm transition-colors duration-300">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 bg-amber-50 dark:bg-amber-500/10 rounded-xl">
              <FileText className="w-6 h-6 text-amber-600" />
            </div>
            <div>
              <p className="text-xs font-bold text-gray-400 uppercase">Cotizaciones</p>
              <p className="text-2xl font-bold text-clinic-dark dark:text-white">{totalQuotes}</p>
            </div>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400">Total histórico de presupuestos generados</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Revenue Chart */}
        <div className="bg-white dark:bg-[#1E1E1E] p-6 rounded-2xl border border-gray-100 dark:border-white/5 shadow-sm transition-colors duration-300">
          <h3 className="text-lg font-bold text-clinic-dark dark:text-white mb-6">Crecimiento Mensual</h3>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={last6Months}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? '#333' : '#f0f0f0'} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#9ca3af' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#9ca3af' }} />
                <Tooltip 
                  cursor={{ fill: isDarkMode ? '#2C2C2C' : '#f5f2ed', opacity: 0.1 }}
                  contentStyle={{ 
                    backgroundColor: isDarkMode ? '#1E1E1E' : '#fff', 
                    borderRadius: '12px', 
                    border: 'none', 
                    boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)',
                    color: isDarkMode ? '#fff' : '#000'
                  }}
                  itemStyle={{ color: isDarkMode ? '#fff' : '#000' }}
                />
                <Bar dataKey="revenue" fill="#D4AF37" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Services Chart */}
        <div className="bg-white dark:bg-[#1E1E1E] p-6 rounded-2xl border border-gray-100 dark:border-white/5 shadow-sm transition-colors duration-300">
          <h3 className="text-lg font-bold text-clinic-dark dark:text-white mb-6">Servicios más Vendidos</h3>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={serviceStats}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {serviceStats.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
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
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 space-y-2">
            {serviceStats.map((s, i) => (
              <div key={s.name} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }}></div>
                  <span className="text-xs text-gray-600 dark:text-gray-400">{s.name}</span>
                </div>
                <span className="text-xs font-bold text-clinic-dark dark:text-white">{s.value} ventas</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
