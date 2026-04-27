import React, { useState } from 'react';
import { 
  FileText, 
  Plus, 
  Search, 
  Download, 
  Send, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  ArrowRight, 
  Trash2, 
  X,
  DollarSign,
  User,
  Briefcase,
  Percent,
  Mail,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Quote, Client, Service, QuoteItem } from '../types';
import { db } from '../firebase';
import { collection, addDoc, serverTimestamp, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import DocumentTemplate from './DocumentTemplate';
import { generateDocumentPDF, sendDocumentEmail } from '../lib/documentUtils';

interface QuotesViewProps {
  quotes: Quote[];
  clients: Client[];
  services: Service[];
  clinicName: string;
  clinicId: string;
}

export default function QuotesView({ quotes, clients, services, clinicName, clinicId }: QuotesViewProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedQuote, setSelectedQuote] = useState<Quote | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [activeTemplateQuote, setActiveTemplateQuote] = useState<Quote | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    clientId: '',
    items: [] as QuoteItem[],
    status: 'pending' as const
  });

  const filteredQuotes = quotes.filter(q => {
    const client = clients.find(c => c.id === q.clientId);
    return client?.name.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const calculateTotal = (items: QuoteItem[]) => {
    return items.reduce((acc, item) => acc + (item.price * item.quantity) - item.discount, 0);
  };

  const addItem = () => {
    setFormData({
      ...formData,
      items: [...formData.items, { serviceId: '', quantity: 1, price: 0, discount: 0 }]
    });
  };

  const removeItem = (index: number) => {
    const newItems = [...formData.items];
    newItems.splice(index, 1);
    setFormData({ ...formData, items: newItems });
  };

  const updateItem = (index: number, field: keyof QuoteItem, value: any) => {
    const newItems = [...formData.items];
    newItems[index] = { ...newItems[index], [field]: value };
    
    // Auto-fill price if serviceId changes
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
      if (selectedQuote) {
        await updateDoc(doc(db, 'quotes', selectedQuote.id), {
          ...formData,
          total,
          updatedAt: serverTimestamp()
        });
      } else {
        await addDoc(collection(db, 'quotes'), {
          ...formData,
          clinicId,
          total,
          createdAt: serverTimestamp()
        });
      }
      setIsModalOpen(false);
      setFormData({ clientId: '', items: [], status: 'pending' });
      setSelectedQuote(null);
    } catch (error) {
      console.error("Error saving quote", error);
    }
  };

  const convertToInvoice = async (quote: Quote) => {
    if (window.confirm('¿Deseas convertir esta cotización en una factura?')) {
      try {
        const invoiceData = {
          clientId: quote.clientId,
          clinicId,
          items: quote.items.map(item => ({
            serviceId: item.serviceId,
            quantity: item.quantity,
            price: item.price
          })),
          total: quote.total,
          paymentMethod: 'cash',
          status: 'pending',
          quoteId: quote.id,
          createdAt: serverTimestamp()
        };
        
        const invRef = await addDoc(collection(db, 'invoices'), invoiceData);
        await updateDoc(doc(db, 'quotes', quote.id), {
          status: 'converted',
          convertedToInvoiceId: invRef.id
        });
        alert('Cotización convertida a factura con éxito');
      } catch (error) {
        console.error("Error converting to invoice", error);
      }
    }
  };

  const handleGeneratePDF = async (quote: Quote) => {
    const client = clients.find(c => c.id === quote.clientId);
    if (!client) return;

    setProcessingId(quote.id);
    setActiveTemplateQuote(quote);

    // Wait for template to render
    setTimeout(async () => {
      const pdf = await generateDocumentPDF('document-template', `Cotizacion_${client.name.replace(/\s/g, '_')}.pdf`);
      if (pdf) {
        pdf.save(`Cotizacion_${client.name.replace(/\s/g, '_')}.pdf`);
      }
      setProcessingId(null);
      setActiveTemplateQuote(null);
    }, 500);
  };

  const handleSendEmail = async (quote: Quote) => {
    const client = clients.find(c => c.id === quote.clientId);
    if (!client || !client.email) {
      alert('El cliente no tiene un correo electrónico registrado.');
      return;
    }

    setProcessingId(quote.id);
    setActiveTemplateQuote(quote);

    // Wait for template to render
    setTimeout(async () => {
      const pdf = await generateDocumentPDF('document-template', `Cotizacion_${client.name.replace(/\s/g, '_')}.pdf`);
      if (pdf) {
        const success = await sendDocumentEmail(
          client.email!,
          `Tu Cotización Personalizada - ${clinicName}`,
          `
            <div style="font-family: sans-serif; color: #4A4238; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #D4AF37; border-radius: 10px;">
              <h1 style="color: #D4AF37; text-align: center;">¡Hola ${client.name}!</h1>
              <p>Es un placer saludarte de <strong>${clinicName}</strong>.</p>
              <p>Adjunto a este correo encontrarás la cotización detallada para tu tratamiento personalizado de masajes postoperatorios y cuidado corporal.</p>
              <p>Hemos diseñado este plan pensando exclusivamente en tus necesidades y en los mejores resultados para tu bienestar.</p>
              <div style="text-align: center; margin: 30px 0;">
                <a href="https://wa.me/15550000000" style="background-color: #D4AF37; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold;">Agendar mi Cita</a>
              </div>
              <p style="font-size: 12px; color: #8C7E6A; text-align: center;">Si tienes alguna duda, puedes responder a este correo o escribirnos por WhatsApp.</p>
            </div>
          `,
          pdf,
          `Cotizacion_${client.name.replace(/\s/g, '_')}.pdf`
        );

        if (success) {
          alert('Cotización enviada con éxito por correo electrónico.');
        } else {
          alert('Hubo un error al enviar el correo. Verifica la configuración de Resend.');
        }
      }
      setProcessingId(null);
      setActiveTemplateQuote(null);
    }, 500);
  };

  const sendWhatsApp = (quote: Quote) => {
    const client = clients.find(c => c.id === quote.clientId);
    if (!client) return;
    
    const message = `Hola ${client.name}! 💆‍♀️ Tu plan personalizado en Aura Estética está listo. Total: $${quote.total.toLocaleString()}. ¿Te gustaría agendar tu primera sesión?`;
    const url = `https://wa.me/${client.phone.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input 
            type="text" 
            placeholder="Buscar por cliente..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-white dark:bg-[#1E1E1E] border border-gray-200 dark:border-white/5 rounded-xl focus:outline-none focus:ring-2 focus:ring-clinic-gold/20 dark:text-white transition-colors duration-300"
          />
        </div>
        <button 
          onClick={() => {
            setSelectedQuote(null);
            setFormData({ clientId: '', items: [], status: 'pending' });
            setIsModalOpen(true);
          }}
          className="btn-primary"
        >
          <Plus className="w-5 h-5" />
          Nueva Cotización
        </button>
      </div>

      <div className="bg-white dark:bg-[#1E1E1E] rounded-2xl border border-gray-100 dark:border-white/5 shadow-sm overflow-hidden transition-colors duration-300">
        <table className="w-full text-left">
          <thead className="bg-clinic-beige/30 dark:bg-white/5 border-b border-gray-100 dark:border-white/5">
            <tr>
              <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase">Cliente</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase">Fecha</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase">Total</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase">Estado</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-400 uppercase text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50 dark:divide-white/5">
            {filteredQuotes.map((quote) => {
              const client = clients.find(c => c.id === quote.clientId);
              return (
                <tr key={quote.id} className="hover:bg-gray-50 dark:hover:bg-white/5 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-clinic-gold/10 dark:bg-clinic-gold/20 text-clinic-gold rounded-full flex items-center justify-center font-bold text-xs">
                        {client?.name.charAt(0)}
                      </div>
                      <span className="font-bold text-clinic-dark dark:text-white">{client?.name || 'Desconocido'}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400">
                    {quote.createdAt?.toDate ? format(quote.createdAt.toDate(), 'PP', { locale: es }) : 'Reciente'}
                  </td>
                  <td className="px-6 py-4 font-bold text-clinic-dark dark:text-white">
                    ${quote.total.toLocaleString()}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`text-[10px] font-bold uppercase px-2 py-1 rounded-full ${
                      quote.status === 'converted' ? 'bg-green-50 dark:bg-green-500/10 text-green-600' : 
                      quote.status === 'pending' ? 'bg-amber-50 dark:bg-amber-500/10 text-amber-600' : 'bg-blue-50 dark:bg-blue-500/10 text-blue-600'
                    }`}>
                      {quote.status}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <button 
                        onClick={() => handleGeneratePDF(quote)}
                        disabled={processingId === quote.id}
                        className="p-2 hover:bg-clinic-gold/10 dark:hover:bg-white/5 text-gray-400 hover:text-clinic-gold rounded-lg transition-colors disabled:opacity-50"
                        title="Descargar PDF"
                      >
                        {processingId === quote.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                      </button>
                      <button 
                        onClick={() => handleSendEmail(quote)}
                        disabled={processingId === quote.id}
                        className="p-2 hover:bg-blue-50 dark:hover:bg-white/5 text-gray-400 hover:text-blue-600 rounded-lg transition-colors disabled:opacity-50"
                        title="Enviar por Correo"
                      >
                        {processingId === quote.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
                      </button>
                      <button 
                        onClick={() => sendWhatsApp(quote)}
                        className="p-2 hover:bg-green-50 dark:hover:bg-white/5 text-gray-400 hover:text-green-600 rounded-lg transition-colors"
                        title="Enviar por WhatsApp"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                      {quote.status !== 'converted' && (
                        <button 
                          onClick={() => convertToInvoice(quote)}
                          className="p-2 hover:bg-blue-50 dark:hover:bg-white/5 text-gray-400 hover:text-blue-600 rounded-lg transition-colors"
                          title="Convertir a Factura"
                        >
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      )}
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
                <h3 className="text-xl font-bold text-clinic-dark dark:text-white">Nueva Cotización</h3>
                <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-gray-100 dark:hover:bg-white/5 rounded-full text-gray-400">
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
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

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-clinic-dark dark:text-white">Servicios / Programas</h4>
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
                        <div className="col-span-12 md:col-span-5 space-y-1">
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
                        <div className="col-span-4 md:col-span-2 space-y-1">
                          <label className="text-[10px] font-bold text-gray-400 uppercase">Cant.</label>
                          <input 
                            type="number" 
                            value={item.quantity}
                            onChange={(e) => updateItem(index, 'quantity', Number(e.target.value))}
                            className="w-full px-3 py-1.5 bg-white dark:bg-[#2C2C2C] border border-gray-200 dark:border-white/5 rounded-lg text-sm dark:text-white"
                          />
                        </div>
                        <div className="col-span-4 md:col-span-2 space-y-1">
                          <label className="text-[10px] font-bold text-gray-400 uppercase">Precio</label>
                          <input 
                            type="number" 
                            value={item.price}
                            onChange={(e) => updateItem(index, 'price', Number(e.target.value))}
                            className="w-full px-3 py-1.5 bg-white dark:bg-[#2C2C2C] border border-gray-200 dark:border-white/5 rounded-lg text-sm dark:text-white"
                          />
                        </div>
                        <div className="col-span-4 md:col-span-2 space-y-1">
                          <label className="text-[10px] font-bold text-gray-400 uppercase">Desc.</label>
                          <input 
                            type="number" 
                            value={item.discount}
                            onChange={(e) => updateItem(index, 'discount', Number(e.target.value))}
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
                  <p className="text-xs text-gray-400 uppercase font-bold">Total Estimado</p>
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
                    Guardar Cotización
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Hidden Template for PDF Generation */}
      <div className="fixed -left-[2000px] top-0">
        {activeTemplateQuote && (
          <DocumentTemplate 
            type="quote"
            data={activeTemplateQuote}
            client={clients.find(c => c.id === activeTemplateQuote.clientId)!}
            services={services}
            clinicName={clinicName}
          />
        )}
      </div>
    </div>
  );
}
