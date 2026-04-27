import React, { useState } from 'react';
import { 
  Briefcase, 
  Plus, 
  Search, 
  Clock, 
  DollarSign, 
  Layers, 
  Trash2, 
  Edit2, 
  X,
  Sparkles,
  Package
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Service } from '../types';
import { db } from '../firebase';
import { collection, addDoc, serverTimestamp, doc, updateDoc, deleteDoc } from 'firebase/firestore';

interface ServicesViewProps {
  services: Service[];
  clinicId: string;
}

export default function ServicesView({ services, clinicId }: ServicesViewProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    price: 0,
    duration: 60,
    type: 'service' as 'service' | 'program',
    sessionsCount: 1
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (selectedService) {
        await updateDoc(doc(db, 'services', selectedService.id), {
          ...formData,
          updatedAt: serverTimestamp()
        });
      } else {
        await addDoc(collection(db, 'services'), {
          ...formData,
          clinicId,
          createdAt: serverTimestamp()
        });
      }
      setIsModalOpen(false);
      setFormData({ name: '', price: 0, duration: 60, type: 'service', sessionsCount: 1 });
      setSelectedService(null);
    } catch (error) {
      console.error("Error saving service", error);
    }
  };

  const openEdit = (service: Service) => {
    setSelectedService(service);
    setFormData({
      name: service.name,
      price: service.price,
      duration: service.duration,
      type: service.type,
      sessionsCount: service.sessionsCount || 1
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('¿Estás seguro de eliminar este servicio?')) {
      await deleteDoc(doc(db, 'services', id));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-clinic-dark dark:text-white">Servicios y Programas</h2>
        <button 
          onClick={() => {
            setSelectedService(null);
            setFormData({ name: '', price: 0, duration: 60, type: 'service', sessionsCount: 1 });
            setIsModalOpen(true);
          }}
          className="btn-primary"
        >
          <Plus className="w-5 h-5" />
          Nuevo Servicio
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {services.map((service) => (
          <motion.div
            layout
            key={service.id}
            className="bg-white dark:bg-[#1E1E1E] rounded-2xl border border-gray-100 dark:border-white/5 shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden"
          >
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <div className={`p-3 rounded-xl ${service.type === 'program' ? 'bg-purple-50 dark:bg-purple-500/10 text-purple-600' : 'bg-clinic-gold/10 dark:bg-clinic-gold/20 text-clinic-gold'}`}>
                  {service.type === 'program' ? <Package className="w-6 h-6" /> : <Sparkles className="w-6 h-6" />}
                </div>
                <div className="flex gap-2">
                  <button onClick={() => openEdit(service)} className="p-2 hover:bg-gray-100 dark:hover:bg-white/5 rounded-lg text-gray-400 hover:text-clinic-gold transition-colors">
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleDelete(service.id)} className="p-2 hover:bg-gray-100 dark:hover:bg-white/5 rounded-lg text-gray-400 hover:text-red-500 transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <h3 className="text-lg font-bold text-clinic-dark dark:text-white mb-1">{service.name}</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                {service.type === 'program' ? `Paquete de ${service.sessionsCount} sesiones` : 'Servicio individual'}
              </p>

              <div className="flex items-center justify-between pt-4 border-t border-gray-50 dark:border-white/5">
                <div className="flex flex-col">
                  <span className="text-xs text-gray-400 uppercase font-bold">Precio</span>
                  <span className="text-xl font-bold text-clinic-dark dark:text-white">${service.price.toLocaleString()}</span>
                </div>
                <div className="flex flex-col items-end">
                  <span className="text-xs text-gray-400 uppercase font-bold">Duración</span>
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-400 flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {service.duration} min
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        ))}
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
                  {selectedService ? 'Editar Servicio' : 'Nuevo Servicio'}
                </h3>
                <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-gray-100 dark:hover:bg-white/5 rounded-full text-gray-400">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Nombre del Servicio</label>
                  <input 
                    required
                    type="text" 
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    className="w-full px-4 py-2 bg-white dark:bg-[#2C2C2C] border border-gray-200 dark:border-white/5 rounded-lg focus:ring-2 focus:ring-clinic-gold/20 dark:text-white"
                    placeholder="Ej: Masaje Postoperatorio"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Tipo</label>
                    <select 
                      value={formData.type}
                      onChange={(e) => setFormData({...formData, type: e.target.value as any})}
                      className="w-full px-4 py-2 bg-white dark:bg-[#2C2C2C] border border-gray-200 dark:border-white/5 rounded-lg focus:ring-2 focus:ring-clinic-gold/20 dark:text-white"
                    >
                      <option value="service">Servicio Individual</option>
                      <option value="program">Programa / Paquete</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Precio ($)</label>
                    <input 
                      required
                      type="number" 
                      value={formData.price}
                      onChange={(e) => setFormData({...formData, price: Number(e.target.value)})}
                      className="w-full px-4 py-2 bg-white dark:bg-[#2C2C2C] border border-gray-200 dark:border-white/5 rounded-lg focus:ring-2 focus:ring-clinic-gold/20 dark:text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Duración (min)</label>
                    <input 
                      required
                      type="number" 
                      value={formData.duration}
                      onChange={(e) => setFormData({...formData, duration: Number(e.target.value)})}
                      className="w-full px-4 py-2 bg-white dark:bg-[#2C2C2C] border border-gray-200 dark:border-white/5 rounded-lg focus:ring-2 focus:ring-clinic-gold/20 dark:text-white"
                    />
                  </div>
                  {formData.type === 'program' && (
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Número de Sesiones</label>
                      <input 
                        required
                        type="number" 
                        value={formData.sessionsCount}
                        onChange={(e) => setFormData({...formData, sessionsCount: Number(e.target.value)})}
                        className="w-full px-4 py-2 bg-white dark:bg-[#2C2C2C] border border-gray-200 dark:border-white/5 rounded-lg focus:ring-2 focus:ring-clinic-gold/20 dark:text-white"
                      />
                    </div>
                  )}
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
                    {selectedService ? 'Actualizar Servicio' : 'Crear Servicio'}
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
