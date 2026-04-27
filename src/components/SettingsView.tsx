import React, { useState, useEffect } from 'react';
import { 
  Settings, 
  Building2, 
  Image as ImageIcon, 
  Moon, 
  Sun, 
  Save, 
  MessageCircle, 
  Mail,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { motion } from 'motion/react';
import { db } from '../firebase';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { ClinicConfig } from '../types';

interface SettingsViewProps {
  isDarkMode: boolean;
  setIsDarkMode: (val: boolean) => void;
}

export default function SettingsView({ isDarkMode, setIsDarkMode }: SettingsViewProps) {
  const [config, setConfig] = useState<ClinicConfig>({
    name: 'Aura Estética',
    logoUrl: '',
    whatsappNumber: '',
    emailNotifications: '',
    updatedAt: null
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const docRef = doc(db, 'settings', 'clinic_config');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setConfig(docSnap.data() as ClinicConfig);
        }
      } catch (error) {
        console.error("Error fetching config:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchConfig();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      await setDoc(doc(db, 'settings', 'clinic_config'), {
        ...config,
        updatedAt: serverTimestamp()
      });
      setMessage({ type: 'success', text: 'Configuración guardada correctamente' });
      // Reload page to apply changes globally if needed, or just let state handle it
      // For name/logo, we'll need App.tsx to listen to this doc
    } catch (error) {
      console.error("Error saving config:", error);
      setMessage({ type: 'error', text: 'Error al guardar la configuración' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-clinic-gold border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex items-center gap-3 mb-2">
        <div className="p-2 bg-clinic-gold/10 rounded-lg">
          <Settings className="w-6 h-6 text-clinic-gold" />
        </div>
        <h2 className="text-2xl font-bold text-clinic-dark dark:text-white">Configuración del Sistema</h2>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* General Info */}
        <div className="bg-white dark:bg-[#1E1E1E] p-6 rounded-2xl border border-gray-100 dark:border-white/5 shadow-sm space-y-6 transition-colors duration-300">
          <div className="flex items-center gap-2 mb-2">
            <Building2 className="w-5 h-5 text-clinic-gold" />
            <h3 className="text-lg font-bold text-clinic-dark dark:text-white">Información de la Clínica</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Nombre de la Clínica</label>
              <input 
                type="text" 
                value={config.name}
                onChange={(e) => setConfig({...config, name: e.target.value})}
                className="w-full px-4 py-2 bg-white dark:bg-[#2C2C2C] border border-gray-200 dark:border-white/5 rounded-lg focus:ring-2 focus:ring-clinic-gold/20 dark:text-white"
                placeholder="Ej: Aura Estética"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">URL del Logo</label>
              <div className="flex gap-2">
                <input 
                  type="text" 
                  value={config.logoUrl}
                  onChange={(e) => setConfig({...config, logoUrl: e.target.value})}
                  className="flex-1 px-4 py-2 bg-white dark:bg-[#2C2C2C] border border-gray-200 dark:border-white/5 rounded-lg focus:ring-2 focus:ring-clinic-gold/20 dark:text-white"
                  placeholder="https://ejemplo.com/logo.png"
                />
                {config.logoUrl && (
                  <div className="w-10 h-10 bg-gray-100 dark:bg-white/5 rounded-lg overflow-hidden shrink-0 border border-gray-200 dark:border-white/5">
                    <img src={config.logoUrl} alt="Preview" className="w-full h-full object-contain" referrerPolicy="no-referrer" />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Notifications & Reminders */}
        <div className="bg-white dark:bg-[#1E1E1E] p-6 rounded-2xl border border-gray-100 dark:border-white/5 shadow-sm space-y-6 transition-colors duration-300">
          <div className="flex items-center gap-2 mb-2">
            <MessageCircle className="w-5 h-5 text-clinic-gold" />
            <h3 className="text-lg font-bold text-clinic-dark dark:text-white">Recordatorios y Notificaciones</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Número de WhatsApp (Remitente)</label>
              <div className="relative">
                <MessageCircle className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input 
                  type="tel" 
                  value={config.whatsappNumber}
                  onChange={(e) => setConfig({...config, whatsappNumber: e.target.value})}
                  className="w-full pl-10 pr-4 py-2 bg-white dark:bg-[#2C2C2C] border border-gray-200 dark:border-white/5 rounded-lg focus:ring-2 focus:ring-clinic-gold/20 dark:text-white"
                  placeholder="+54 9 11 ..."
                />
              </div>
              <p className="text-[10px] text-gray-400 mt-1">Número desde el cual se enviarán los recordatorios.</p>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Email para Notificaciones</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input 
                  type="email" 
                  value={config.emailNotifications}
                  onChange={(e) => setConfig({...config, emailNotifications: e.target.value})}
                  className="w-full pl-10 pr-4 py-2 bg-white dark:bg-[#2C2C2C] border border-gray-200 dark:border-white/5 rounded-lg focus:ring-2 focus:ring-clinic-gold/20 dark:text-white"
                  placeholder="admin@auraestetica.com"
                />
              </div>
              <p className="text-[10px] text-gray-400 mt-1">Email donde recibirás alertas del sistema.</p>
            </div>
          </div>
        </div>

        {/* Appearance */}
        <div className="bg-white dark:bg-[#1E1E1E] p-6 rounded-2xl border border-gray-100 dark:border-white/5 shadow-sm space-y-6 transition-colors duration-300">
          <div className="flex items-center gap-2 mb-2">
            <Sun className="w-5 h-5 text-clinic-gold" />
            <h3 className="text-lg font-bold text-clinic-dark dark:text-white">Apariencia</h3>
          </div>

          <div className="flex items-center justify-between p-4 bg-clinic-beige/20 dark:bg-white/5 rounded-xl">
            <div>
              <p className="font-bold text-clinic-dark dark:text-white">Modo Oscuro</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Cambia el tema visual de la aplicación</p>
            </div>
            <button 
              type="button"
              onClick={() => setIsDarkMode(!isDarkMode)}
              className={`relative w-14 h-7 rounded-full transition-colors duration-300 ${isDarkMode ? 'bg-clinic-gold' : 'bg-gray-200'}`}
            >
              <div className={`absolute top-1 left-1 w-5 h-5 bg-white rounded-full shadow-sm transition-transform duration-300 flex items-center justify-center ${isDarkMode ? 'translate-x-7' : 'translate-x-0'}`}>
                {isDarkMode ? <Moon className="w-3 h-3 text-clinic-gold" /> : <Sun className="w-3 h-3 text-gray-400" />}
              </div>
            </button>
          </div>
        </div>

        {message && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`p-4 rounded-xl flex items-center gap-3 ${message.type === 'success' ? 'bg-green-50 text-green-700 border border-green-100' : 'bg-red-50 text-red-700 border border-red-100'}`}
          >
            {message.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
            <p className="text-sm font-medium">{message.text}</p>
          </motion.div>
        )}

        <div className="flex justify-end">
          <button 
            type="submit"
            disabled={saving}
            className="btn-primary px-8 py-3 shadow-lg shadow-clinic-gold/20 disabled:opacity-50"
          >
            {saving ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <Save className="w-5 h-5" />
                Guardar Cambios
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
