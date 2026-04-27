import React, { useState } from 'react';
import { 
  CreditCard, 
  Plus, 
  Search, 
  Download, 
  CheckCircle2, 
  Clock, 
  Trash2, 
  X,
  DollarSign,
  User,
  Briefcase,
  Wallet,
  ArrowRight,
  Mail,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Invoice, Client, Service, InvoiceItem } from '../types';
import { db } from '../firebase';
import { collection, addDoc, serverTimestamp, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import DocumentTemplate from './DocumentTemplate';
import { generateDocumentPDF, sendDocumentEmail } from '../lib/documentUtils';

interface InvoicesViewProps {
  invoices: Invoice[];
  clients: Client[];
  services: Service[];
  clinicName: string;
  clinicId: string;
}

export default function InvoicesView({ invoices, clients, services, clinicName, clinicId }: InvoicesViewProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [activeTemplateInvoice, setActiveTemplateInvoice] = useState<Invoice | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    clientId: '',
    items: [] as InvoiceItem[],
    paymentMethod: 'cash' as 'cash' | 'transfer' | 'card',
    status: 'paid' as const
  });

  const filteredInvoices = invoices.filter(inv => {
    const client = clients.find(c => c.id === inv.clientId);
    return client?.name.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const calculateTotal = (items: InvoiceItem[]) => {
    return items.reduce((acc, item) => acc + (item.price * item.quantity), 0);
  };

  const addItem = () => {
    setFormData({
      ...formData,
      items: [...formData.items, { serviceId: '', quantity: 1, price: 0 }]
    });
  };

  const removeItem = (index: number) => {
    const newItems = [...formData.items];
    newItems.splice(index, 1);
    setFormData({ ...formData, items: newItems });
  };

  const updateItem = (index: number, field: keyof InvoiceItem, value: any) => {
    const newItems = [...formData.items];
    newItems[index] = { ...newItems[index], [field]: value };
    
    if (field === 'serviceId') {
      const service = services.find(s => s.id === value);
      if (service) newItems[index].price = service.price;
    }
    
    setFormData({ ...formData, items: newItems });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.items.length === 0) return alert('Agrega al menos un servicio');
    
    try {
      const total = calculateTotal(formData.items);
      await addDoc(collection(db, 'invoices'), {
        ...formData,
        clinicId,
        total,
        createdAt: serverTimestamp()
      });
      setIsModalOpen(false);
      setFormData({ clientId: '', items: [], paymentMethod: 'cash', status: 'paid' });
    } catch (error) {
      console.error("Error saving invoice", error);
    }
  };

  const handleGeneratePDF = async (invoice: Invoice) => {
    const client = clients.find(c => c.id === invoice.clientId);
    if (!client) return;

    setProcessingId(invoice.id);
    setActiveTemplateInvoice(invoice);

    // Wait for template to render
    setTimeout(async () => {
      const pdf = await generateDocumentPDF('document-template', `Factura_${client.name.replace(/\s/g, '_')}.pdf`);
      if (pdf) {
        pdf.save(`Factura_${client.name.replace(/\s/g, '_')}.pdf`);
      }
      setProcessingId(null);
      setActiveTemplateInvoice(null);
    }, 500);
  };

  const handleSendEmail = async (invoice: Invoice) => {
    const client = clients.find(c => c.id === invoice.clientId);
    if (!client || !client.email) {
      alert('El cliente no tiene un correo electrónico registrado.');
      return;
    }

    setProcessingId(invoice.id);
    setActiveTemplateInvoice(invoice);

    // Wait for template to render
    setTimeout(async () => {
      const pdf = await generateDocumentPDF('document-template', `Factura_${client.name.replace(/\s/g, '_')}.pdf`);
      if (pdf) {
        const success = await sendDocumentEmail(
          client.email!,
          `Tu Comprobante de Pago - ${clinicName}`,
          `
            <div style="font-family: sans-serif; color: #4A4238; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #D4AF37; border-radius: 10px;">
              <h1 style="color: #D4AF37; text-align: center;">¡Gracias por tu visita!</h1>
              <p>Hola ${client.name},</p>
              <p>Adjunto a este correo encontrarás el comprobante de pago de tu sesión en <strong>${clinicName}</strong>.</p>
              <p>Esperamos que hayas disfrutado de tu tratamiento y que te sientas renovada.</p>
              <p>¡Nos vemos pronto!</p>
              <div style="text-align: center; margin: 30px 0;">
                <a href="https://wa.me/15550000000" style="background-color: #D4AF37; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold;">Agendar mi Próxima Cita</a>
              </div>
              <p style="font-size: 12px; color: #8C7E6A; text-align: center;">Aura Estética & Masajes - Tu bienestar es nuestra mayor exclusividad.</p>
            </div>
          `,
          pdf,
          `Factura_${client.name.replace(/\s/g, '_')}.pdf`
        );

        if (success) {
          alert('Factura enviada con éxito por correo electrónico.');
        } else {
          alert('Hubo un error al enviar el correo. Verifica la configuración de Resend.');
        }
      }
      setProcessingId(null);
      setActiveTemplateInvoice(null);
    }, 500);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input 
            type="text" 
            placeholder="Buscar facturas por cliente..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-white dark:bg-[#1E1E1E] border border-gray-200 dark:border-white/5 rounded-xl focus:outline-none focus:ring-2 focus:ring-clinic-gold/20 dark:text-white transition-colors duration-300"
          />
        </div>
        <button 
          onClick={() => {
            setFormData({ clientId: '', items: [], paymentMethod: 'cash', status: 'paid' });
            setIsModalOpen(true);
          }}
          className="btn-primary"
        >
          <Plus className="w-5 h-5" />
          Nueva Factura
        </button>
      </div>

      <div className="bg-white dark:bg-[#1E1E1E] rounded-2xl border border-gray-100 dark:border-white/5 shadow-sm overflow-hidden transition-colors duration-300">
        <table className="w-full text-left">
          <thead className="bg-clinic-beige/30 dark:bg-white/5 border-b border-gray-100 dark:border-white/5">
            <tr>
              <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase">Cliente</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase">Fecha</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase">Método</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase">Total</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50 dark:divide-white/5">
            {filteredInvoices.map((inv) => {
              const client = clients.find(c => c.id === inv.clientId);
              return (
                <tr key={inv.id} className="hover:bg-gray-50 dark:hover:bg-white/5 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-green-50 dark:bg-green-500/10 text-green-600 rounded-full flex items-center justify-center font-bold text-xs">
                        {client?.name.charAt(0)}
                      </div>
                      <span className="font-bold text-clinic-dark dark:text-white">{client?.name || 'Desconocido'}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400">
                    {inv.createdAt?.toDate ? format(inv.createdAt.toDate(), 'PP', { locale: es }) : 'Reciente'}
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-xs font-medium text-gray-600 dark:text-gray-400 uppercase flex items-center gap-1">
                      <Wallet className="w-3 h-3" /> {inv.paymentMethod}
                    </span>
                  </td>
                  <td className="px-6 py-4 font-bold text-clinic-dark dark:text-white">
                    ${inv.total.toLocaleString()}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <button 
                        onClick={() => handleGeneratePDF(inv)}
                        disabled={processingId === inv.id}
                        className="p-2 hover:bg-clinic-gold/10 dark:hover:bg-white/5 text-gray-400 hover:text-clinic-gold rounded-lg transition-colors disabled:opacity-50"
                        title="Descargar Comprobante"
                      >
                        {processingId === inv.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                      </button>
                      <button 
                        onClick={() => handleSendEmail(inv)}
                        disabled={processingId === inv.id}
                        className="p-2 hover:bg-blue-50 dark:hover:bg-white/5 text-gray-400 hover:text-blue-600 rounded-lg transition-colors disabled:opacity-50"
                        title="Enviar por Correo"
                      >
                        {processingId === inv.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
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
              className="relative bg-white dark:bg-[#1E1E1E] w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] transition-colors duration-300"
            >
              <div className="p-6 border-b border-gray-100 dark:border-white/5 flex justify-between items-center">
                <h3 className="text-xl font-bold text-clinic-dark dark:text-white">Nueva Factura</h3>
                <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-gray-100 dark:hover:bg-white/5 rounded-full text-gray-400">
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                    <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Método de Pago</label>
                    <select 
                      required
                      value={formData.paymentMethod}
                      onChange={(e) => setFormData({...formData, paymentMethod: e.target.value as any})}
                      className="w-full px-4 py-2 bg-white dark:bg-[#2C2C2C] border border-gray-200 dark:border-white/5 rounded-lg focus:ring-2 focus:ring-clinic-gold/20 dark:text-white"
                    >
                      <option value="cash">Efectivo</option>
                      <option value="transfer">Transferencia</option>
                      <option value="card">Tarjeta</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-clinic-dark dark:text-white">Items de Facturación</h4>
                    <button 
                      type="button" 
                      onClick={addItem}
                      className="text-xs font-bold text-clinic-gold flex items-center gap-1 hover:underline"
                    >
                      <Plus className="w-4 h-4" /> Añadir Item
                    </button>
                  </div>
                  
                  <div className="space-y-3">
                    {formData.items.map((item, index) => (
                      <div key={index} className="grid grid-cols-12 gap-3 p-4 bg-clinic-beige/20 dark:bg-white/5 rounded-xl relative group">
                        <div className="col-span-12 md:col-span-6 space-y-1">
                          <label className="text-[10px] font-bold text-gray-400 uppercase">Servicio</label>
                          <select 
                            required
                            value={item.serviceId}
                            onChange={(e) => updateItem(index, 'serviceId', e.target.value)}
                            className="w-full px-3 py-1.5 bg-white dark:bg-[#2C2C2C] border border-gray-200 dark:border-white/5 rounded-lg text-sm dark:text-white"
                          >
                            <option value="">Seleccionar...</option>
                            {services.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                          </select>
                        </div>
                        <div className="col-span-6 md:col-span-3 space-y-1">
                          <label className="text-[10px] font-bold text-gray-400 uppercase">Cant.</label>
                          <input 
                            type="number" 
                            value={item.quantity}
                            onChange={(e) => updateItem(index, 'quantity', Number(e.target.value))}
                            className="w-full px-3 py-1.5 bg-white dark:bg-[#2C2C2C] border border-gray-200 dark:border-white/5 rounded-lg text-sm dark:text-white"
                          />
                        </div>
                        <div className="col-span-6 md:col-span-3 space-y-1">
                          <label className="text-[10px] font-bold text-gray-400 uppercase">Precio</label>
                          <input 
                            type="number" 
                            value={item.price}
                            onChange={(e) => updateItem(index, 'price', Number(e.target.value))}
                            className="w-full px-3 py-1.5 bg-white dark:bg-[#2C2C2C] border border-gray-200 dark:border-white/5 rounded-lg text-sm dark:text-white"
                          />
                        </div>
                        <button 
                          type="button" 
                          onClick={() => removeItem(index)}
                          className="absolute -top-2 -right-2 p-1 bg-white dark:bg-[#2C2C2C] border border-gray-100 dark:border-white/10 rounded-full text-red-500 shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </form>

              <div className="p-6 border-t border-gray-100 dark:border-white/5 bg-clinic-beige/10 dark:bg-white/5 flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-400 uppercase font-bold">Total Facturado</p>
                  <p className="text-2xl font-bold text-clinic-dark dark:text-white">${calculateTotal(formData.items).toLocaleString()}</p>
                </div>
                <div className="flex gap-3">
                  <button 
                    type="button" 
                    onClick={() => setIsModalOpen(false)} 
                    className="px-6 py-3 border border-gray-200 dark:border-white/10 rounded-xl font-bold text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors"
                  >
                    Cancelar
                  </button>
                  <button 
                    onClick={handleSubmit}
                    className="px-6 py-3 bg-clinic-gold text-white rounded-xl font-bold hover:bg-clinic-gold/90 shadow-lg shadow-clinic-gold/20"
                  >
                    Generar Factura
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Hidden Template for PDF Generation */}
      <div className="fixed -left-[2000px] top-0">
        {activeTemplateInvoice && (
          <DocumentTemplate 
            type="invoice"
            data={activeTemplateInvoice}
            client={clients.find(c => c.id === activeTemplateInvoice.clientId)!}
            services={services}
            clinicName={clinicName}
          />
        )}
      </div>
    </div>
  );
}
