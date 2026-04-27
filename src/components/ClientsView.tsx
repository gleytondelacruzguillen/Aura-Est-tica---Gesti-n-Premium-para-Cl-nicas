import React, { useState } from 'react';
import { 
  Users, 
  Plus, 
  Search, 
  MoreVertical, 
  Phone, 
  Mail, 
  Calendar, 
  History, 
  Camera, 
  Filter,
  ChevronRight,
  UserPlus,
  Trash2,
  Edit2,
  CheckCircle2,
  Clock,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Client, Appointment, SessionRecord } from '../types';
import { db } from '../firebase';
import { collection, addDoc, serverTimestamp, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { OperationType, handleFirestoreError } from '../App';

interface ClientsViewProps {
  clients: Client[];
  appointments: Appointment[];
  sessions: SessionRecord[];
  clinicId: string;
}

export default function ClientsView({ clients, appointments, sessions, clinicId }: ClientsViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    notes: '',
    status: 'active' as const
  });

  const filteredClients = clients.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.phone.includes(searchTerm)
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (selectedClient) {
        await updateDoc(doc(db, 'clients', selectedClient.id), {
          ...formData,
          updatedAt: serverTimestamp()
        });
      } else {
        const clientRef = await addDoc(collection(db, 'clients'), {
          ...formData,
          clinicId,
          photos: [],
          createdAt: serverTimestamp()
        });

        // Create notification
        await addDoc(collection(db, 'notifications'), {
          type: 'new_client',
          clinicId,
          title: 'Nuevo Cliente Registrado',
          message: `Se ha registrado a ${formData.name} en el sistema.`,
          read: false,
          targetId: clientRef.id,
          createdAt: serverTimestamp()
        });
      }
      setIsModalOpen(false);
      setFormData({ name: '', phone: '', email: '', notes: '', status: 'active' });
      setSelectedClient(null);
    } catch (error) {
      handleFirestoreError(error, selectedClient ? OperationType.UPDATE : OperationType.CREATE, 'clients');
    }
  };

  const openEdit = (client: Client) => {
    setSelectedClient(client);
    setFormData({
      name: client.name,
      phone: client.phone,
      email: client.email || '',
      notes: client.notes || '',
      status: client.status
    });
    setIsModalOpen(true);
  };

  const viewDetails = (client: Client) => {
    setSelectedClient(client);
    setIsDetailModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Header Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input 
            type="text" 
            placeholder="Buscar por nombre o teléfono..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-white dark:bg-[#1E1E1E] border border-gray-200 dark:border-white/5 rounded-xl focus:outline-none focus:ring-2 focus:ring-clinic-gold/20 dark:text-white transition-colors duration-300"
          />
        </div>
        <button 
          onClick={() => {
            setSelectedClient(null);
            setFormData({ name: '', phone: '', email: '', notes: '', status: 'active' });
            setIsModalOpen(true);
          }}
          className="btn-primary"
        >
          <UserPlus className="w-5 h-5" />
          Nuevo Cliente
        </button>
      </div>

      {/* Clients Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredClients.map((client) => (
          <motion.div
            layout
            key={client.id}
            className="bg-white dark:bg-[#1E1E1E] rounded-2xl border border-gray-100 dark:border-white/5 shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden group"
          >
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <div className="w-12 h-12 bg-clinic-beige dark:bg-white/5 rounded-full flex items-center justify-center text-clinic-gold font-bold text-xl">
                  {client.name.charAt(0)}
                </div>
                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => openEdit(client)} className="p-2 hover:bg-gray-100 dark:hover:bg-white/5 rounded-lg text-gray-400 hover:text-clinic-gold">
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button onClick={() => viewDetails(client)} className="p-2 hover:bg-gray-100 dark:hover:bg-white/5 rounded-lg text-gray-400 hover:text-clinic-gold">
                    <History className="w-4 h-4" />
                  </button>
                </div>
              </div>
              
              <h3 className="text-lg font-bold text-clinic-dark dark:text-white mb-1">{client.name}</h3>
              <div className="space-y-2 mb-4">
                <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                  <Phone className="w-4 h-4" />
                  {client.phone}
                </div>
                {client.email && (
                  <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                    <Mail className="w-4 h-4" />
                    {client.email}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-gray-50 dark:border-white/5">
                <span className={`text-[10px] font-bold uppercase px-2 py-1 rounded-full ${
                  client.status === 'active' ? 'bg-green-50 dark:bg-green-500/10 text-green-600' : 
                  client.status === 'in-treatment' ? 'bg-blue-50 dark:bg-blue-500/10 text-blue-600' : 'bg-gray-50 dark:bg-gray-500/10 text-gray-600'
                }`}>
                  {client.status}
                </span>
                <button 
                  onClick={() => viewDetails(client)}
                  className="text-sm font-medium text-clinic-gold flex items-center gap-1 hover:underline"
                >
                  Ver Perfil <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Add/Edit Modal */}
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
                  {selectedClient ? 'Editar Cliente' : 'Nuevo Cliente'}
                </h3>
                <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-gray-100 dark:hover:bg-white/5 rounded-full text-gray-400">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Nombre Completo</label>
                    <input 
                      required
                      type="text" 
                      value={formData.name}
                      onChange={(e) => setFormData({...formData, name: e.target.value})}
                      className="w-full px-4 py-2 bg-white dark:bg-[#2C2C2C] border border-gray-200 dark:border-white/5 rounded-lg focus:ring-2 focus:ring-clinic-gold/20 dark:text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">WhatsApp</label>
                    <input 
                      required
                      type="tel" 
                      value={formData.phone}
                      onChange={(e) => setFormData({...formData, phone: e.target.value})}
                      className="w-full px-4 py-2 bg-white dark:bg-[#2C2C2C] border border-gray-200 dark:border-white/5 rounded-lg focus:ring-2 focus:ring-clinic-gold/20 dark:text-white"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Email (Opcional)</label>
                  <input 
                    type="email" 
                    value={formData.email}
                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                    className="w-full px-4 py-2 bg-white dark:bg-[#2C2C2C] border border-gray-200 dark:border-white/5 rounded-lg focus:ring-2 focus:ring-clinic-gold/20 dark:text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Estado</label>
                  <select 
                    value={formData.status}
                    onChange={(e) => setFormData({...formData, status: e.target.value as any})}
                    className="w-full px-4 py-2 bg-white dark:bg-[#2C2C2C] border border-gray-200 dark:border-white/5 rounded-lg focus:ring-2 focus:ring-clinic-gold/20 dark:text-white"
                  >
                    <option value="active">Activo</option>
                    <option value="in-treatment">En Tratamiento</option>
                    <option value="inactive">Inactivo</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Notas</label>
                  <textarea 
                    rows={3}
                    value={formData.notes}
                    onChange={(e) => setFormData({...formData, notes: e.target.value})}
                    className="w-full px-4 py-2 bg-white dark:bg-[#2C2C2C] border border-gray-200 dark:border-white/5 rounded-lg focus:ring-2 focus:ring-clinic-gold/20 dark:text-white"
                  />
                </div>
                <div className="pt-4 flex gap-3">
                  <button 
                    type="button" 
                    onClick={() => setIsModalOpen(false)} 
                    className="flex-1 py-3 border border-gray-200 dark:border-white/10 rounded-xl font-bold text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors"
                  >
                    Cancelar
                  </button>
                  <button 
                    type="submit" 
                    className="flex-1 py-3 bg-clinic-gold text-white rounded-xl font-bold hover:bg-clinic-gold/90 transition-colors shadow-lg shadow-clinic-gold/20"
                  >
                    {selectedClient ? 'Guardar Cambios' : 'Registrar Cliente'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Detail Modal */}
      <AnimatePresence>
        {isDetailModalOpen && selectedClient && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDetailModalOpen(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, x: 100 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 100 }}
              className="relative bg-white dark:bg-[#1E1E1E] w-full max-w-4xl h-[90vh] rounded-2xl shadow-2xl overflow-hidden flex flex-col transition-colors duration-300"
            >
              <div className="p-6 border-b border-gray-100 dark:border-white/5 flex justify-between items-center bg-clinic-beige/30 dark:bg-white/5">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-clinic-gold text-white rounded-full flex items-center justify-center text-2xl font-bold">
                    {selectedClient.name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-clinic-dark dark:text-white">{selectedClient.name}</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{selectedClient.phone} • {selectedClient.status}</p>
                  </div>
                </div>
                <button onClick={() => setIsDetailModalOpen(false)} className="p-2 hover:bg-gray-100 dark:hover:bg-white/5 rounded-full text-gray-400">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-8">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Left Column: Info & Photos */}
                  <div className="space-y-8">
                    <section>
                      <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4">Información General</h4>
                      <div className="space-y-4">
                        <div className="bg-clinic-beige/20 dark:bg-white/5 p-4 rounded-xl">
                          <p className="text-xs font-bold text-gray-400 uppercase mb-1">Notas</p>
                          <p className="text-sm text-gray-700 dark:text-gray-300">{selectedClient.notes || 'Sin notas adicionales'}</p>
                        </div>
                        <div className="bg-clinic-beige/20 dark:bg-white/5 p-4 rounded-xl">
                          <p className="text-xs font-bold text-gray-400 uppercase mb-1">Miembro desde</p>
                          <p className="text-sm text-gray-700 dark:text-gray-300">
                            {selectedClient.createdAt?.toDate ? format(selectedClient.createdAt.toDate(), 'PPP', { locale: es }) : 'Reciente'}
                          </p>
                        </div>
                      </div>
                    </section>

                    <section>
                      <div className="flex items-center justify-between mb-4">
                        <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wider">Fotos Antes/Después</h4>
                        <button className="p-2 bg-clinic-gold/10 text-clinic-gold rounded-lg hover:bg-clinic-gold/20">
                          <Camera className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {selectedClient.photos && selectedClient.photos.length > 0 ? (
                          selectedClient.photos.map((photo, i) => (
                            <img key={i} src={photo} alt="Treatment" className="w-full aspect-square object-cover rounded-lg border border-gray-100 dark:border-white/5" />
                          ))
                        ) : (
                          <div className="col-span-2 py-8 border-2 border-dashed border-gray-100 dark:border-white/5 rounded-xl flex flex-col items-center justify-center text-gray-300 dark:text-gray-600">
                            <Camera className="w-8 h-8 mb-2" />
                            <p className="text-xs">No hay fotos registradas</p>
                          </div>
                        )}
                      </div>
                    </section>
                  </div>

                  {/* Right Column: History */}
                  <div className="lg:col-span-2 space-y-8">
                    <section>
                      <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4">Historial de Citas</h4>
                      <div className="space-y-3">
                        {appointments.filter(a => a.clientId === selectedClient.id).length > 0 ? (
                          appointments.filter(a => a.clientId === selectedClient.id).map((apt) => (
                            <div key={apt.id} className="flex items-center gap-4 p-4 border border-gray-100 dark:border-white/5 rounded-xl hover:bg-gray-50 dark:hover:bg-white/5 transition-colors">
                              <div className="w-10 h-10 bg-blue-50 dark:bg-blue-500/10 text-blue-600 rounded-lg flex items-center justify-center">
                                <Calendar className="w-5 h-5" />
                              </div>
                              <div className="flex-1">
                                <p className="text-sm font-bold text-clinic-dark dark:text-white">{apt.date} a las {apt.time}</p>
                                <p className="text-xs text-gray-500 dark:text-gray-400">{apt.specialist}</p>
                              </div>
                              <span className={`text-[10px] font-bold uppercase px-2 py-1 rounded-full ${
                                apt.status === 'completed' ? 'bg-green-50 dark:bg-green-500/10 text-green-600' : 'bg-blue-50 dark:bg-blue-500/10 text-blue-600'
                              }`}>
                                {apt.status}
                              </span>
                            </div>
                          ))
                        ) : (
                          <p className="text-sm text-gray-400 italic">No hay citas registradas</p>
                        )}
                      </div>
                    </section>

                    <section>
                      <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4">Seguimiento de Sesiones</h4>
                      <div className="space-y-3">
                        {sessions.filter(s => s.clientId === selectedClient.id).length > 0 ? (
                          sessions.filter(s => s.clientId === selectedClient.id).map((session) => (
                            <div key={session.id} className="p-4 border border-gray-100 dark:border-white/5 rounded-xl">
                              <div className="flex justify-between items-center mb-2">
                                <p className="text-sm font-bold text-clinic-dark dark:text-white">Sesión {session.sessionNumber} de {session.totalSessions}</p>
                                <span className="text-xs text-gray-400">{format(session.date?.toDate ? session.date.toDate() : new Date(), 'PP', { locale: es })}</span>
                              </div>
                              <div className="w-full bg-gray-100 dark:bg-white/5 h-2 rounded-full overflow-hidden mb-2">
                                <div 
                                  className="bg-clinic-gold h-full transition-all duration-500" 
                                  style={{ width: `${(session.sessionNumber / session.totalSessions) * 100}%` }}
                                />
                              </div>
                              <p className="text-xs text-gray-600 dark:text-gray-400 italic">{session.notes}</p>
                            </div>
                          ))
                        ) : (
                          <p className="text-sm text-gray-400 italic">No hay sesiones registradas</p>
                        )}
                      </div>
                    </section>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
