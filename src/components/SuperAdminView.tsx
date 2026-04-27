import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  Building2, 
  Users, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle,
  Search,
  Filter,
  MoreVertical,
  ExternalLink,
  Loader2,
  Package,
  Plus,
  Trash2,
  Check
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { db } from '../firebase';
import { collection, onSnapshot, query, orderBy, doc, updateDoc, addDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { Clinic, UserProfile, SaaSPlan } from '../types';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

export default function SuperAdminView() {
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [plans, setPlans] = useState<SaaSPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'active' | 'suspended'>('all');
  const [view, setView] = useState<'clinics' | 'plans'>('clinics');
  
  // Plan Modal State
  const [isPlanModalOpen, setIsPlanModalOpen] = useState(false);
  const [newPlan, setNewPlan] = useState<Partial<SaaSPlan>>({
    name: '',
    price: 0,
    features: [],
    maxClients: 100,
    maxServices: 20,
    maxAppointmentsPerMonth: 200
  });
  const [featureInput, setFeatureInput] = useState('');

  useEffect(() => {
    const unsubClinics = onSnapshot(
      query(collection(db, 'clinics'), orderBy('createdAt', 'desc')),
      (snap) => {
        setClinics(snap.docs.map(d => ({ id: d.id, ...d.data() } as Clinic)));
      }
    );

    const unsubUsers = onSnapshot(
      query(collection(db, 'users'), orderBy('createdAt', 'desc')),
      (snap) => {
        setUsers(snap.docs.map(d => ({ uid: d.id, ...d.data() } as UserProfile)));
      }
    );

    const unsubPlans = onSnapshot(
      query(collection(db, 'saas_plans'), orderBy('price', 'asc')),
      (snap) => {
        setPlans(snap.docs.map(d => ({ id: d.id, ...d.data() } as SaaSPlan)));
        setLoading(false);
      }
    );

    return () => {
      unsubClinics();
      unsubUsers();
      unsubPlans();
    };
  }, []);

  const handleUpdateStatus = async (clinicId: string, newStatus: Clinic['status']) => {
    try {
      await updateDoc(doc(db, 'clinics', clinicId), {
        status: newStatus
      });
    } catch (error) {
      console.error("Error updating clinic status", error);
    }
  };

  const handleUpdatePlan = async (clinicId: string, planId: string) => {
    try {
      await updateDoc(doc(db, 'clinics', clinicId), {
        planId: planId
      });
    } catch (error) {
      console.error("Error updating clinic plan", error);
    }
  };

  const handleCreatePlan = async () => {
    if (!newPlan.name) return;
    try {
      await addDoc(collection(db, 'saas_plans'), {
        ...newPlan,
        createdAt: serverTimestamp()
      });
      setIsPlanModalOpen(false);
      setNewPlan({
        name: '',
        price: 0,
        features: [],
        maxClients: 100,
        maxServices: 20,
        maxAppointmentsPerMonth: 200
      });
    } catch (error) {
      console.error("Error creating plan", error);
    }
  };

  const handleDeletePlan = async (id: string) => {
    if (confirm('¿Estás seguro de eliminar este plan?')) {
      try {
        await deleteDoc(doc(db, 'saas_plans', id));
      } catch (error) {
        console.error("Error deleting plan", error);
      }
    }
  };

  const filteredClinics = clinics.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-clinic-gold animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-purple-100 dark:bg-purple-500/20 rounded-lg">
            <ShieldCheck className="w-6 h-6 text-purple-600" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-clinic-dark dark:text-white">Panel de Super Admin</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">Control global de la plataforma SaaS</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex bg-white dark:bg-[#1E1E1E] p-1 rounded-2xl border border-gray-100 dark:border-white/5 mr-4">
            <button 
              onClick={() => setView('clinics')}
              className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${view === 'clinics' ? 'bg-clinic-gold text-white' : 'text-gray-400'}`}
            >
              Clínicas
            </button>
            <button 
              onClick={() => setView('plans')}
              className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${view === 'plans' ? 'bg-clinic-gold text-white' : 'text-gray-400'}`}
            >
              Paquetes
            </button>
          </div>
          <div className="bg-white dark:bg-[#1E1E1E] p-4 rounded-2xl border border-gray-100 dark:border-white/5 shadow-sm flex items-center gap-4">
            <div className="text-right">
              <p className="text-xs font-bold text-gray-400 uppercase">Total Clínicas</p>
              <p className="text-xl font-bold text-clinic-dark dark:text-white">{clinics.length}</p>
            </div>
            <div className="w-px h-8 bg-gray-100 dark:bg-white/5" />
            <div className="text-right">
              <p className="text-xs font-bold text-gray-400 uppercase">Pendientes</p>
              <p className="text-xl font-bold text-amber-500">{clinics.filter(c => c.status === 'pending').length}</p>
            </div>
          </div>
        </div>
      </div>

      {view === 'clinics' ? (
        <>
          {/* Filters */}
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input 
                type="text" 
                placeholder="Buscar clínicas por nombre..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-11 pr-4 py-3 bg-white dark:bg-[#1E1E1E] border border-gray-100 dark:border-white/5 rounded-2xl focus:ring-2 focus:ring-clinic-gold/20 dark:text-white outline-none"
              />
            </div>
            <div className="flex items-center gap-2 bg-white dark:bg-[#1E1E1E] p-1 rounded-2xl border border-gray-100 dark:border-white/5">
              {(['all', 'pending', 'active', 'suspended'] as const).map((status) => (
                <button
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                    statusFilter === status 
                      ? 'bg-clinic-gold text-white shadow-md' 
                      : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-white/5'
                  }`}
                >
                  {status === 'all' ? 'Todas' : status === 'pending' ? 'Pendientes' : status === 'active' ? 'Activas' : 'Suspendidas'}
                </button>
              ))}
            </div>
          </div>

          {/* Clinics Table */}
          <div className="bg-white dark:bg-[#1E1E1E] rounded-3xl border border-gray-100 dark:border-white/5 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-50 dark:border-white/5">
                    <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase">Clínica</th>
                    <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase">Propietario</th>
                    <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase">Paquete</th>
                    <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase">Estado</th>
                    <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase">Fecha Registro</th>
                    <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 dark:divide-white/5">
                  {filteredClinics.map((clinic) => {
                    const owner = users.find(u => u.uid === clinic.ownerUid);
                    const currentPlan = plans.find(p => p.id === clinic.planId);
                    return (
                      <tr key={clinic.id} className="hover:bg-gray-50 dark:hover:bg-white/5 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-clinic-gold/10 rounded-xl flex items-center justify-center">
                              <Building2 className="w-5 h-5 text-clinic-gold" />
                            </div>
                            <span className="font-bold text-clinic-dark dark:text-white">{clinic.name}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-col">
                            <span className="text-sm font-medium text-clinic-dark dark:text-white">{owner?.displayName || 'N/A'}</span>
                            <span className="text-xs text-gray-500">{owner?.email || 'N/A'}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <select 
                            value={clinic.planId || ''}
                            onChange={(e) => handleUpdatePlan(clinic.id, e.target.value)}
                            className="bg-gray-50 dark:bg-[#2C2C2C] border border-gray-100 dark:border-white/5 rounded-lg px-2 py-1 text-xs font-bold text-clinic-dark dark:text-white outline-none"
                          >
                            <option value="">Sin Paquete</option>
                            {plans.map(p => (
                              <option key={p.id} value={p.id}>{p.name}</option>
                            ))}
                          </select>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            {clinic.status === 'active' && <CheckCircle2 className="w-4 h-4 text-green-500" />}
                            {clinic.status === 'pending' && <AlertTriangle className="w-4 h-4 text-amber-500" />}
                            {clinic.status === 'suspended' && <XCircle className="w-4 h-4 text-red-500" />}
                            <span className={`text-sm font-medium ${
                              clinic.status === 'active' ? 'text-green-600' : 
                              clinic.status === 'pending' ? 'text-amber-600' : 'text-red-600'
                            }`}>
                              {clinic.status === 'active' ? 'Activa' : clinic.status === 'pending' ? 'Pendiente' : 'Suspendida'}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-500">
                          {clinic.createdAt?.toDate ? format(clinic.createdAt.toDate(), 'dd MMM yyyy', { locale: es }) : 'N/A'}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex justify-end gap-2">
                            {clinic.status !== 'active' && (
                              <button 
                                onClick={() => handleUpdateStatus(clinic.id, 'active')}
                                className="p-2 text-green-600 hover:bg-green-50 dark:hover:bg-green-500/10 rounded-lg transition-colors"
                                title="Activar"
                              >
                                <CheckCircle2 className="w-5 h-5" />
                              </button>
                            )}
                            {clinic.status !== 'suspended' && (
                              <button 
                                onClick={() => handleUpdateStatus(clinic.id, 'suspended')}
                                className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-colors"
                                title="Suspender"
                              >
                                <XCircle className="w-5 h-5" />
                              </button>
                            )}
                            <button className="p-2 text-gray-400 hover:bg-gray-100 dark:hover:bg-white/5 rounded-lg transition-colors">
                              <MoreVertical className="w-5 h-5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {filteredClinics.length === 0 && (
              <div className="p-12 text-center text-gray-500">
                No se encontraron clínicas con los filtros aplicados.
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="text-xl font-bold text-clinic-dark dark:text-white">Paquetes SaaS</h3>
            <button 
              onClick={() => setIsPlanModalOpen(true)}
              className="bg-clinic-gold text-white px-4 py-2 rounded-xl font-bold flex items-center gap-2 hover:scale-105 transition-all"
            >
              <Plus className="w-5 h-5" />
              Nuevo Paquete
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {plans.map(plan => (
              <div key={plan.id} className="bg-white dark:bg-[#1E1E1E] p-6 rounded-3xl border border-gray-100 dark:border-white/5 shadow-sm space-y-4 relative group">
                <button 
                  onClick={() => handleDeletePlan(plan.id)}
                  className="absolute top-4 right-4 p-2 text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <div className="w-12 h-12 bg-clinic-gold/10 rounded-2xl flex items-center justify-center">
                  <Package className="w-6 h-6 text-clinic-gold" />
                </div>
                <div>
                  <h4 className="text-lg font-bold text-clinic-dark dark:text-white">{plan.name}</h4>
                  <p className="text-2xl font-black text-clinic-gold">${plan.price}<span className="text-sm font-normal text-gray-400">/mes</span></p>
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-bold text-gray-400 uppercase">Límites</p>
                  <div className="grid grid-cols-2 gap-2 text-xs text-gray-500">
                    <div className="bg-gray-50 dark:bg-white/5 p-2 rounded-lg">
                      <p className="font-bold text-clinic-dark dark:text-white">{plan.maxClients}</p>
                      <p>Clientes</p>
                    </div>
                    <div className="bg-gray-50 dark:bg-white/5 p-2 rounded-lg">
                      <p className="font-bold text-clinic-dark dark:text-white">{plan.maxServices}</p>
                      <p>Servicios</p>
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-bold text-gray-400 uppercase">Características</p>
                  <ul className="space-y-1">
                    {plan.features.map((f, i) => (
                      <li key={i} className="text-sm text-gray-500 flex items-center gap-2">
                        <Check className="w-4 h-4 text-green-500" />
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Plan Modal */}
      <AnimatePresence>
        {isPlanModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white dark:bg-[#1E1E1E] w-full max-w-lg rounded-3xl shadow-2xl p-8 space-y-6"
            >
              <div className="flex justify-between items-center">
                <h3 className="text-2xl font-bold text-clinic-dark dark:text-white">Crear Nuevo Paquete</h3>
                <button onClick={() => setIsPlanModalOpen(false)} className="p-2 hover:bg-gray-100 dark:hover:bg-white/5 rounded-full">
                  <XCircle className="w-6 h-6 text-gray-400" />
                </button>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-400 uppercase">Nombre del Paquete</label>
                    <input 
                      type="text" 
                      value={newPlan.name}
                      onChange={(e) => setNewPlan({...newPlan, name: e.target.value})}
                      className="w-full p-3 bg-gray-50 dark:bg-[#2C2C2C] border border-gray-100 dark:border-white/5 rounded-xl outline-none dark:text-white"
                      placeholder="Ej: Plan Pro"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-400 uppercase">Precio Mensual ($)</label>
                    <input 
                      type="number" 
                      value={newPlan.price}
                      onChange={(e) => setNewPlan({...newPlan, price: Number(e.target.value)})}
                      className="w-full p-3 bg-gray-50 dark:bg-[#2C2C2C] border border-gray-100 dark:border-white/5 rounded-xl outline-none dark:text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-400 uppercase">Máx Clientes</label>
                    <input 
                      type="number" 
                      value={newPlan.maxClients}
                      onChange={(e) => setNewPlan({...newPlan, maxClients: Number(e.target.value)})}
                      className="w-full p-3 bg-gray-50 dark:bg-[#2C2C2C] border border-gray-100 dark:border-white/5 rounded-xl outline-none dark:text-white"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-400 uppercase">Máx Servicios</label>
                    <input 
                      type="number" 
                      value={newPlan.maxServices}
                      onChange={(e) => setNewPlan({...newPlan, maxServices: Number(e.target.value)})}
                      className="w-full p-3 bg-gray-50 dark:bg-[#2C2C2C] border border-gray-100 dark:border-white/5 rounded-xl outline-none dark:text-white"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-400 uppercase">Citas/Mes</label>
                    <input 
                      type="number" 
                      value={newPlan.maxAppointmentsPerMonth}
                      onChange={(e) => setNewPlan({...newPlan, maxAppointmentsPerMonth: Number(e.target.value)})}
                      className="w-full p-3 bg-gray-50 dark:bg-[#2C2C2C] border border-gray-100 dark:border-white/5 rounded-xl outline-none dark:text-white"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-400 uppercase">Características</label>
                  <div className="flex gap-2">
                    <input 
                      type="text" 
                      value={featureInput}
                      onChange={(e) => setFeatureInput(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && featureInput && (setNewPlan({...newPlan, features: [...(newPlan.features || []), featureInput]}), setFeatureInput(''))}
                      className="flex-1 p-3 bg-gray-50 dark:bg-[#2C2C2C] border border-gray-100 dark:border-white/5 rounded-xl outline-none dark:text-white"
                      placeholder="Ej: Reportes avanzados"
                    />
                    <button 
                      onClick={() => {
                        if (featureInput) {
                          setNewPlan({...newPlan, features: [...(newPlan.features || []), featureInput]});
                          setFeatureInput('');
                        }
                      }}
                      className="p-3 bg-clinic-gold text-white rounded-xl"
                    >
                      <Plus className="w-5 h-5" />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {newPlan.features?.map((f, i) => (
                      <span key={i} className="px-3 py-1 bg-clinic-gold/10 text-clinic-gold text-xs font-bold rounded-full flex items-center gap-2">
                        {f}
                        <button onClick={() => setNewPlan({...newPlan, features: newPlan.features?.filter((_, idx) => idx !== i)})}><XCircle className="w-3 h-3" /></button>
                      </span>
                    ))}
                  </div>
                </div>

                <button 
                  onClick={handleCreatePlan}
                  className="w-full bg-clinic-dark dark:bg-clinic-gold text-white py-4 rounded-2xl font-bold text-lg hover:scale-[1.02] transition-all shadow-xl shadow-clinic-gold/20"
                >
                  Crear Paquete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
