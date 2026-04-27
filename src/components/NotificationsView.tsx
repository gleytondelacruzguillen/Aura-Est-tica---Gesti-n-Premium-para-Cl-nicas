import React from 'react';
import { 
  Bell, 
  CheckCircle2, 
  UserPlus, 
  Calendar, 
  AlertCircle, 
  Trash2, 
  Check,
  Clock
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { SystemNotification } from '../types';
import { db } from '../firebase';
import { doc, updateDoc, deleteDoc, writeBatch, collection } from 'firebase/firestore';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

interface NotificationsViewProps {
  notifications: SystemNotification[];
  clinicId: string;
}

export default function NotificationsView({ notifications, clinicId }: NotificationsViewProps) {
  const markAsRead = async (id: string) => {
    await updateDoc(doc(db, 'notifications', id), { read: true });
  };

  const deleteNotification = async (id: string) => {
    await deleteDoc(doc(db, 'notifications', id));
  };

  const markAllAsRead = async () => {
    const batch = writeBatch(db);
    notifications.filter(n => !n.read).forEach(n => {
      batch.update(doc(db, 'notifications', n.id), { read: true });
    });
    await batch.commit();
  };

  const getIcon = (type: SystemNotification['type']) => {
    switch (type) {
      case 'new_client': return <UserPlus className="w-5 h-5 text-blue-500" />;
      case 'appointment_confirmed': return <Calendar className="w-5 h-5 text-green-500" />;
      case 'system_alert': return <AlertCircle className="w-5 h-5 text-amber-500" />;
      default: return <Bell className="w-5 h-5 text-gray-500" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-clinic-dark dark:text-white">Alertas del Sistema</h2>
        <button 
          onClick={markAllAsRead}
          className="text-sm font-bold text-clinic-gold hover:underline flex items-center gap-1"
        >
          <Check className="w-4 h-4" /> Marcar todas como leídas
        </button>
      </div>

      <div className="space-y-4">
        <AnimatePresence mode="popLayout">
          {notifications.length > 0 ? (
            notifications.map((notif) => (
              <motion.div
                layout
                key={notif.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className={`p-4 rounded-2xl border transition-all duration-300 ${
                  notif.read 
                    ? 'bg-white dark:bg-[#1E1E1E] border-gray-100 dark:border-white/5 opacity-70' 
                    : 'bg-white dark:bg-[#1E1E1E] border-clinic-gold/30 dark:border-clinic-gold/50 shadow-sm'
                }`}
              >
                <div className="flex items-start gap-4">
                  <div className={`p-3 rounded-xl ${
                    notif.type === 'new_client' ? 'bg-blue-50 dark:bg-blue-500/10' : 
                    notif.type === 'appointment_confirmed' ? 'bg-green-50 dark:bg-green-500/10' : 'bg-amber-50 dark:bg-amber-500/10'
                  }`}>
                    {getIcon(notif.type)}
                  </div>
                  <div className="flex-1">
                    <div className="flex justify-between items-start">
                      <h4 className={`font-bold ${notif.read ? 'text-gray-500 dark:text-gray-400' : 'text-clinic-dark dark:text-white'}`}>
                        {notif.title}
                      </h4>
                      <span className="text-[10px] text-gray-400 font-medium">
                        {notif.createdAt?.toDate ? format(notif.createdAt.toDate(), 'PPp', { locale: es }) : 'Reciente'}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{notif.message}</p>
                    <div className="mt-3 flex gap-3">
                      {!notif.read && (
                        <button 
                          onClick={() => markAsRead(notif.id)}
                          className="text-xs font-bold text-clinic-gold hover:underline flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3 h-3" /> Marcar como leída
                        </button>
                      )}
                      <button 
                        onClick={() => deleteNotification(notif.id)}
                        className="text-xs font-bold text-red-400 hover:text-red-500 flex items-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" /> Eliminar
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))
          ) : (
            <div className="py-20 text-center space-y-4 opacity-30 dark:text-white">
              <Bell className="w-16 h-16 mx-auto" />
              <p className="text-lg font-medium">No tienes notificaciones</p>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
