import React, { useState } from 'react';
import { 
  Sparkles, 
  User, 
  Building2, 
  ArrowRight, 
  CheckCircle2,
  AlertCircle,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { auth, db } from '../firebase';
import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { doc, setDoc, serverTimestamp, getDoc } from 'firebase/firestore';

interface AuthViewProps {
  onAuthComplete: () => void;
}

export default function AuthView({ onAuthComplete }: AuthViewProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [clinicName, setClinicName] = useState('');

  const handleGoogleAuth = async () => {
    setLoading(true);
    setError(null);
    console.log("Starting Google Auth...");
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      console.log("Auth success, user:", user.email);

      // Check if user profile exists
      const userRef = doc(db, 'users', user.uid);
      const userSnap = await getDoc(userRef);

      if (mode === 'register') {
        if (userSnap.exists()) {
          setMode('login');
          setError('Esta cuenta ya está registrada. Por favor, inicia sesión.');
          setLoading(false);
          return;
        }

        if (!clinicName.trim()) {
          setError('Por favor, ingresa el nombre de tu clínica.');
          setLoading(false);
          return;
        }

        console.log("Creating new clinic and profile...");
        // Check if this is the superadmin email trying to register a clinic
        const isSuperAdminEmail = user.email === 'clipsgleyton@gmail.com';
        const clinicId = isSuperAdminEmail ? 'system' : `clinic_${Date.now()}`;
        const role = isSuperAdminEmail ? 'superadmin' : 'admin';

        // Create Clinic (only if not superadmin)
        if (!isSuperAdminEmail) {
          await setDoc(doc(db, 'clinics', clinicId), {
            id: clinicId,
            name: clinicName,
            ownerUid: user.uid,
            status: 'pending',
            plan: 'free',
            createdAt: serverTimestamp()
          });
        }

        // Create User Profile
        await setDoc(doc(db, 'users', user.uid), {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          clinicId: clinicId,
          role: role,
          status: 'active',
          createdAt: serverTimestamp()
        });

        // Initial Clinic Config
        await setDoc(doc(db, 'settings', `config_${clinicId}`), {
          clinicId: clinicId,
          name: isSuperAdminEmail ? 'Aura SaaS Admin' : clinicName,
          logoUrl: '',
          updatedAt: serverTimestamp()
        });
        console.log("Registration complete.");
      } else {
        if (!userSnap.exists()) {
          console.log("Profile not found, checking for superadmin...");
          // If superadmin email, create profile automatically
          if (user.email === 'clipsgleyton@gmail.com') {
            console.log("Superadmin detected, creating profile...");
            await setDoc(doc(db, 'users', user.uid), {
              uid: user.uid,
              email: user.email,
              displayName: user.displayName,
              clinicId: 'system',
              role: 'superadmin',
              status: 'active',
              createdAt: serverTimestamp()
            });
          } else {
            console.log("Not superadmin, redirecting to register.");
            setMode('register');
            setError('No encontramos una cuenta asociada. Por favor, regístrate para crear tu clínica.');
            setLoading(false);
            return;
          }
        } else {
          console.log("Existing profile found.");
        }
      }

      onAuthComplete();
    } catch (err: any) {
      console.error("Auth error details:", err);
      if (err.code === 'auth/popup-blocked') {
        setError('El navegador bloqueó la ventana emergente. Por favor, permite las ventanas emergentes para este sitio.');
      } else {
        setError('Ocurrió un error durante la autenticación. Inténtalo de nuevo.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = () => {
    auth.signOut();
    setError(null);
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-clinic-beige dark:bg-[#121212] p-4 transition-colors duration-300">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full bg-white dark:bg-[#1E1E1E] p-8 rounded-3xl shadow-2xl border border-gray-100 dark:border-white/5 space-y-8"
      >
        <div className="text-center space-y-2">
          <div className="w-16 h-16 bg-clinic-gold/10 dark:bg-clinic-gold/20 rounded-2xl flex items-center justify-center mx-auto mb-4 rotate-3">
            <Sparkles className="w-8 h-8 text-clinic-gold" />
          </div>
          <h1 className="text-3xl font-bold text-clinic-dark dark:text-white">Aura SaaS</h1>
          <p className="text-gray-500 dark:text-gray-400">
            {mode === 'login' ? 'Bienvenido de nuevo a tu gestión estética' : 'Comienza a profesionalizar tu clínica hoy'}
          </p>
        </div>

        <div className="space-y-4">
          <AnimatePresence mode="wait">
            {mode === 'register' && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-2"
              >
                <label className="text-xs font-bold text-gray-400 uppercase ml-1">Nombre de tu Clínica</label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input 
                    type="text" 
                    value={clinicName}
                    onChange={(e) => setClinicName(e.target.value)}
                    placeholder="Ej: Aura Estética"
                    className="w-full pl-11 pr-4 py-3 bg-gray-50 dark:bg-[#2C2C2C] border border-gray-100 dark:border-white/5 rounded-xl focus:ring-2 focus:ring-clinic-gold/20 dark:text-white outline-none"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {error && (
            <motion.div 
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className="p-3 bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 text-sm rounded-xl flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              {error}
            </motion.div>
          )}

          <div className="space-y-3">
            <button 
              onClick={handleGoogleAuth}
              disabled={loading}
              className="w-full bg-clinic-dark dark:bg-clinic-gold text-white py-4 rounded-2xl font-bold hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-3 shadow-xl shadow-clinic-gold/20 disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  <User className="w-5 h-5" />
                  {mode === 'login' ? 'Entrar con Google' : 'Registrar con Google'}
                </>
              )}
            </button>

            {auth.currentUser && (
              <button 
                onClick={handleSignOut}
                className="w-full text-gray-400 text-xs hover:text-red-500 transition-colors py-2"
              >
                ¿No eres {auth.currentUser.displayName}? Cerrar Sesión
              </button>
            )}
          </div>
        </div>

        <div className="text-center">
          <button 
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login');
              setError(null);
            }}
            className="text-sm font-medium text-clinic-gold hover:underline flex items-center justify-center gap-1 mx-auto"
          >
            {mode === 'login' ? '¿No tienes una cuenta? Regístrate' : '¿Ya tienes cuenta? Inicia sesión'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="pt-4 border-t border-gray-100 dark:border-white/5 grid grid-cols-3 gap-4">
          <div className="text-center space-y-1">
            <CheckCircle2 className="w-4 h-4 text-clinic-gold mx-auto" />
            <p className="text-[10px] text-gray-400">Multi-clínica</p>
          </div>
          <div className="text-center space-y-1">
            <CheckCircle2 className="w-4 h-4 text-clinic-gold mx-auto" />
            <p className="text-[10px] text-gray-400">Seguro</p>
          </div>
          <div className="text-center space-y-1">
            <CheckCircle2 className="w-4 h-4 text-clinic-gold mx-auto" />
            <p className="text-[10px] text-gray-400">Escalable</p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
