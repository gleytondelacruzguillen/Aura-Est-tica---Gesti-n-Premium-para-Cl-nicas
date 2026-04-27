import React, { useState } from 'react';
import { 
  Calendar as CalendarIcon, 
  Plus, 
  ChevronLeft, 
  ChevronRight, 
  Clock, 
  User, 
  Briefcase, 
  MoreVertical, 
  X,
  CheckCircle2,
  XCircle,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Appointment, Client, Service } from '../types';
import { db } from '../firebase';
import { collection, addDoc, serverTimestamp, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { format, addDays, startOfWeek, endOfWeek, eachDayOfInterval, isSameDay, isToday } from 'date-fns';
import { es } from 'date-fns/locale';

interface AgendaViewProps {
  appointments: Appointment[];
  clients: Client[];
  services: Service[];
  clinicId: string;
}

export default function AgendaView({ appointments, clients, services, clinicId }: AgendaViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedApt, setSelectedApt] = useState<Appointment | null>(null);

  const [formData, setFormData] = useState({
    clientId: '',
    serviceId: '',
    date: format(new Date(), 'yyyy-MM-dd'),
    time: '09:00',
    specialist: '',
    status: 'pending' as const,
    notes: ''
  });

  const weekDays = eachDayOfInterval({
    start: startOfWeek(currentDate, { weekStartsOn: 1 }),
    end: endOfWeek(currentDate, { weekStartsOn: 1 })
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (selectedApt) {
        await updateDoc(doc(db, 'appointments', selectedApt.id), {
          ...formData,
          updatedAt: serverTimestamp()
        });

        // Create notification if status changed to confirmed
        if (selectedApt.status !== 'confirmed' && formData.status === 'confirmed') {
          const client = clients.find(c => c.id === formData.clientId);
          await addDoc(collection(db, 'notifications'), {
            type: 'appointment_confirmed',
            clinicId,
            title: 'Cita Confirmada',
            message: `La cita de ${client?.name || 'un cliente'} para el ${formData.date} a las ${formData.time} ha sido confirmada.`,
            read: false,
            targetId: selectedApt.id,
            createdAt: serverTimestamp()
          });
        }
      } else {
        const aptRef = await addDoc(collection(db, 'appointments'), {
          ...formData,
          clinicId,
          createdAt: serverTimestamp()
        });

        // Create notification if created as confirmed
        if (formData.status === 'confirmed') {
          const client = clients.find(c => c.id === formData.clientId);
          await addDoc(collection(db, 'notifications'), {
            type: 'appointment_confirmed',
            clinicId,
            title: 'Nueva Cita Confirmada',
            message: `Se ha agendado y confirmado una cita para ${client?.name || 'un cliente'} el ${formData.date} a las ${formData.time}.`,
            read: false,
            targetId: aptRef.id,
            createdAt: serverTimestamp()
          });
        }
      }
      setIsModalOpen(false);
      setFormData({ clientId: '', serviceId: '', date: format(new Date(), 'yyyy-MM-dd'), time: '09:00', specialist: '', status: 'pending', notes: '' });
      setSelectedApt(null);
    } catch (error) {
      console.error("Error saving appointment", error);
    }
  };

  const updateStatus = async (id: string, status: Appointment['status']) => {
    await updateDoc(doc(db, 'appointments', id), { status });
  };

  const openEdit = (apt: Appointment) => {
    setSelectedApt(apt);
    setFormData({
      clientId: apt.clientId,
      serviceId: apt.serviceId,
      date: apt.date,
      time: apt.time,
      specialist: apt.specialist,
      status: apt.status,
      notes: apt.notes || ''
    });
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Calendar Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-[#1E1E1E] p-4 rounded-2xl border border-gray-100 dark:border-white/5 shadow-sm transition-colors duration-300">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setCurrentDate(addDays(currentDate, -7))}
              className="p-2 hover:bg-gray-100 dark:hover:bg-white/5 rounded-lg text-gray-500 dark:text-gray-400"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-clinic-dark dark:text-white min-w-[150px] text-center capitalize">
              {format(currentDate, 'MMMM yyyy', { locale: es })}
            </h3>
            <button 
              onClick={() => setCurrentDate(addDays(currentDate, 7))}
              className="p-2 hover:bg-gray-100 dark:hover:bg-white/5 rounded-lg text-gray-500 dark:text-gray-400"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
          <button 
            onClick={() => setCurrentDate(new Date())}
            className="text-xs font-bold text-clinic-gold bg-clinic-gold/10 px-3 py-1.5 rounded-lg hover:bg-clinic-gold/20"
          >
            Hoy
          </button>
        </div>
        <button 
          onClick={() => {
            setSelectedApt(null);
            setFormData({ clientId: '', serviceId: '', date: format(new Date(), 'yyyy-MM-dd'), time: '09:00', specialist: '', status: 'pending', notes: '' });
            setIsModalOpen(true);
          }}
          className="btn-primary"
        >
          <Plus className="w-5 h-5" />
          Nueva Cita
        </button>
      </div>

      {/* Weekly View */}
      <div className="grid grid-cols-1 md:grid-cols-7 gap-4">
        {weekDays.map((day) => {
          const dayAppointments = appointments.filter(a => isSameDay(new Date(a.date + 'T00:00:00'), day));
          return (
            <div key={day.toString()} className="flex flex-col h-full min-h-[400px]">
              <div className={`p-3 text-center rounded-t-xl border-x border-t border-gray-100 dark:border-white/5 transition-colors duration-300 ${isToday(day) ? 'bg-clinic-gold text-white' : 'bg-white dark:bg-[#1E1E1E] text-gray-500 dark:text-gray-400'}`}>
                <p className="text-[10px] font-bold uppercase tracking-widest">{format(day, 'EEE', { locale: es })}</p>
                <p className="text-xl font-bold">{format(day, 'd')}</p>
              </div>
              <div className="flex-1 bg-white/50 dark:bg-[#1E1E1E]/50 border border-gray-100 dark:border-white/5 rounded-b-xl p-2 space-y-2 overflow-y-auto transition-colors duration-300">
                {dayAppointments.length > 0 ? (
                  dayAppointments.map((apt) => {
                    const client = clients.find(c => c.id === apt.clientId);
                    const service = services.find(s => s.id === apt.serviceId);
                    return (
                      <motion.div
                        layoutId={apt.id}
                        key={apt.id}
                        onClick={() => openEdit(apt)}
                        className={`p-2 rounded-lg border text-left cursor-pointer transition-all hover:scale-[1.02] ${
                          apt.status === 'completed' ? 'bg-green-50 dark:bg-green-500/10 border-green-100 dark:border-green-500/20 text-green-700 dark:text-green-400' :
                          apt.status === 'cancelled' ? 'bg-red-50 dark:bg-red-500/10 border-red-100 dark:border-red-500/20 text-red-700 dark:text-red-400' :
                          'bg-white dark:bg-[#2C2C2C] border-gray-100 dark:border-white/5 text-clinic-dark dark:text-white shadow-sm'
                        }`}
                      >
                        <div className="flex justify-between items-start mb-1">
                          <span className="text-[10px] font-bold opacity-60">{apt.time}</span>
                          {apt.status === 'pending' && <Clock className="w-3 h-3 text-amber-500" />}
                          {apt.status === 'confirmed' && <CheckCircle2 className="w-3 h-3 text-blue-500" />}
                        </div>
                        <p className="text-xs font-bold truncate">{client?.name || 'Desconocido'}</p>
                        <p className="text-[10px] opacity-70 truncate">{service?.name || 'Servicio'}</p>
                      </motion.div>
                    );
                  })
                ) : (
                  <div className="h-full flex items-center justify-center opacity-20 dark:opacity-10">
                    <CalendarIcon className="w-8 h-8 dark:text-white" />
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative bg-white dark:bg-[#1E1E1E] w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden transition-colors duration-300"
            >
              <div className="p-6 border-b border-gray-100 dark:border-white/5 flex justify-between items-center">
                <h3 className="text-xl font-bold text-clinic-dark dark:text-white">
                  {selectedApt ? 'Detalles de la Cita' : 'Nueva Cita'}
                </h3>
                <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-gray-100 dark:hover:bg-white/5 rounded-full text-gray-400">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Cliente</label>
                  <select 
                    required
                    value={formData.clientId}
                    onChange={(e) => setFormData({...formData, clientId: e.target.value})}
                    className="w-full px-4 py-2 bg-white dark:bg-[#2C2C2C] border border-gray-200 dark:border-white/5 rounded-lg focus:ring-2 focus:ring-clinic-gold/20 dark:text-white"
                  >
                    <option value="">Seleccionar cliente...</option>
                    {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Servicio</label>
                  <select 
                    required
                    value={formData.serviceId}
                    onChange={(e) => setFormData({...formData, serviceId: e.target.value})}
                    className="w-full px-4 py-2 bg-white dark:bg-[#2C2C2C] border border-gray-200 dark:border-white/5 rounded-lg focus:ring-2 focus:ring-clinic-gold/20 dark:text-white"
                  >
                    <option value="">Seleccionar servicio...</option>
                    {services.map(s => <option key={s.id} value={s.id}>{s.name} (${s.price})</option>)}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Fecha</label>
                    <input 
                      required
                      type="date" 
                      value={formData.date}
                      onChange={(e) => setFormData({...formData, date: e.target.value})}
                      className="w-full px-4 py-2 bg-white dark:bg-[#2C2C2C] border border-gray-200 dark:border-white/5 rounded-lg focus:ring-2 focus:ring-clinic-gold/20 dark:text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Hora</label>
                    <input 
                      required
                      type="time" 
                      value={formData.time}
                      onChange={(e) => setFormData({...formData, time: e.target.value})}
                      className="w-full px-4 py-2 bg-white dark:bg-[#2C2C2C] border border-gray-200 dark:border-white/5 rounded-lg focus:ring-2 focus:ring-clinic-gold/20 dark:text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Especialista</label>
                    <input 
                      type="text" 
                      value={formData.specialist}
                      onChange={(e) => setFormData({...formData, specialist: e.target.value})}
                      className="w-full px-4 py-2 bg-white dark:bg-[#2C2C2C] border border-gray-200 dark:border-white/5 rounded-lg focus:ring-2 focus:ring-clinic-gold/20 dark:text-white"
                      placeholder="Nombre del especialista"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Estado</label>
                    <select 
                      value={formData.status}
                      onChange={(e) => setFormData({...formData, status: e.target.value as any})}
                      className="w-full px-4 py-2 bg-white dark:bg-[#2C2C2C] border border-gray-200 dark:border-white/5 rounded-lg focus:ring-2 focus:ring-clinic-gold/20 dark:text-white"
                    >
                      <option value="pending">Pendiente</option>
                      <option value="confirmed">Confirmada</option>
                      <option value="cancelled">Cancelada</option>
                      <option value="completed">Completada</option>
                    </select>
                  </div>
                </div>

                {selectedApt && (
                  <div className="flex items-center gap-2 p-3 bg-clinic-beige/30 dark:bg-white/5 rounded-xl">
                    <div className={`w-2 h-2 rounded-full ${selectedApt.reminderSent ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-600'}`} />
                    <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      {selectedApt.reminderSent ? 'Recordatorio enviado por WhatsApp' : 'Recordatorio no enviado'}
                    </span>
                  </div>
                )}

                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Notas</label>
                  <textarea 
                    rows={2}
                    value={formData.notes}
                    onChange={(e) => setFormData({...formData, notes: e.target.value})}
                    className="w-full px-4 py-2 bg-white dark:bg-[#2C2C2C] border border-gray-200 dark:border-white/5 rounded-lg focus:ring-2 focus:ring-clinic-gold/20 dark:text-white"
                  />
                </div>

                <div className="pt-4 flex gap-3">
                  {selectedApt && (
                    <button 
                      type="button" 
                      onClick={async () => {
                        if (window.confirm('¿Eliminar esta cita?')) {
                          await deleteDoc(doc(db, 'appointments', selectedApt.id));
                          setIsModalOpen(false);
                        }
                      }}
                      className="p-3 border border-red-100 dark:border-red-500/20 text-red-500 rounded-xl hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
                    >
                      <XCircle className="w-5 h-5" />
                    </button>
                  )}
                  <button 
                    type="submit" 
                    className="flex-1 py-3 bg-clinic-gold text-white rounded-xl font-bold hover:bg-clinic-gold/90 transition-colors shadow-lg shadow-clinic-gold/20"
                  >
                    {selectedApt ? 'Actualizar Cita' : 'Agendar Cita'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
