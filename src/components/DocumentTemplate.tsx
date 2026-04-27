import React from 'react';
import { Quote, Invoice, Client, Service, SaaSPlan } from '../types';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Check, Phone, MapPin, Sparkles } from 'lucide-react';

interface DocumentTemplateProps {
  type: 'quote' | 'invoice';
  data: Quote | Invoice;
  client: Client;
  services: Service[];
  clinicName: string;
}

export default function DocumentTemplate({ type, data, client, services, clinicName }: DocumentTemplateProps) {
  const isQuote = type === 'quote';
  const date = data.createdAt?.toDate ? data.createdAt.toDate() : new Date();

  return (
    <div 
      id="document-template"
      className="w-[800px] bg-[#FDFBF7] p-12 font-sans text-[#4A4238] relative overflow-hidden"
      style={{ minHeight: '1100px' }}
    >
      {/* Decorative background element */}
      <div className="absolute -top-20 -right-20 w-64 h-64 bg-[rgba(212,175,55,0.05)] rounded-full" />
      <div className="absolute -bottom-20 -left-20 w-64 h-64 bg-[rgba(212,175,55,0.05)] rounded-full" />

      {/* Header */}
      <div className="flex justify-between items-start border-b-2 border-[rgba(212,175,55,0.2)] pb-8 mb-12 relative z-10">
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-[#D4AF37] rounded-xl flex items-center justify-center shadow-lg shadow-[rgba(212,175,55,0.2)]">
              <Sparkles className="text-white w-7 h-7" />
            </div>
            <h1 className="text-3xl font-serif font-bold tracking-tight text-[#2D241E] uppercase">
              {clinicName}
            </h1>
          </div>
          <div className="space-y-1 text-sm text-[#8C7E6A]">
            <div className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-[#D4AF37]" />
              <span>WhatsApp: +1 (555) 000-0000</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#D4AF37]" />
              <span>Av. Exclusividad 123, Suite Premium</span>
            </div>
          </div>
        </div>
        <div className="text-right">
          <h2 className="text-[#D4AF37] font-serif text-xl font-bold uppercase tracking-widest mb-2">
            {isQuote ? 'Cotización' : 'Factura'}
          </h2>
          <p className="text-sm text-[#8C7E6A]">#{data.id.slice(0, 8).toUpperCase()}</p>
          <p className="text-sm text-[#8C7E6A]">{format(date, 'PPP', { locale: es })}</p>
        </div>
      </div>

      {/* Client Info */}
      <div className="mb-12 bg-[rgba(255,255,255,0.5)] p-6 rounded-2xl border border-[rgba(212,175,55,0.1)]">
        <h3 className="text-xs font-bold text-[#D4AF37] uppercase tracking-widest mb-4">Datos de la Clienta</h3>
        <div className="grid grid-cols-2 gap-8">
          <div>
            <p className="text-lg font-bold text-[#2D241E]">{client.name}</p>
            <p className="text-sm text-[#8C7E6A]">{client.phone}</p>
            {client.email && <p className="text-sm text-[#8C7E6A]">{client.email}</p>}
          </div>
          <div className="text-right">
            <p className="text-sm text-[#8C7E6A]">Estado: <span className="text-[#D4AF37] font-bold uppercase">{data.status}</span></p>
          </div>
        </div>
      </div>

      {/* Main Title */}
      <div className="text-center mb-12">
        <h2 className="text-2xl font-serif font-bold text-[#2D241E] mb-2">
          {isQuote ? 'Cotización de Tratamiento Personalizado' : 'Detalle de Servicios Realizados'}
        </h2>
        <div className="w-24 h-1 bg-[#D4AF37] mx-auto rounded-full opacity-30" />
      </div>

      {/* Recommended Treatment (for quotes) */}
      {isQuote && (
        <div className="mb-12">
          <h3 className="text-sm font-bold text-[#D4AF37] uppercase tracking-widest mb-4">Programa Recomendado</h3>
          <div className="bg-[#F5F2ED] p-6 rounded-2xl border-l-4 border-[#D4AF37]">
            <p className="text-lg font-medium text-[#2D241E] mb-4">
              Programa Postoperatorio Especializado & Moldeo Corporal
            </p>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center gap-2 text-sm">
                <Check className="w-4 h-4 text-[#D4AF37]" />
                <span>Masajes postoperatorios especializados</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Check className="w-4 h-4 text-[#D4AF37]" />
                <span>Drenaje linfático manual</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Check className="w-4 h-4 text-[#D4AF37]" />
                <span>Moldeo corporal avanzado</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Check className="w-4 h-4 text-[#D4AF37]" />
                <span>Seguimiento personalizado de resultados</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Items Table */}
      <div className="mb-12">
        <table className="w-full">
          <thead>
            <tr className="text-left border-b border-[rgba(212,175,55,0.2)]">
              <th className="py-4 text-xs font-bold text-[#D4AF37] uppercase tracking-widest">Tratamiento / Sesión</th>
              <th className="py-4 text-xs font-bold text-[#D4AF37] uppercase tracking-widest text-center">Cant.</th>
              <th className="py-4 text-xs font-bold text-[#D4AF37] uppercase tracking-widest text-right">Inversión</th>
              <th className="py-4 text-xs font-bold text-[#D4AF37] uppercase tracking-widest text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[rgba(212,175,55,0.1)]">
            {data.items.map((item, index) => {
              const service = services.find(s => s.id === item.serviceId);
              return (
                <tr key={index}>
                  <td className="py-6">
                    <p className="font-bold text-[#2D241E]">{service?.name || 'Tratamiento Especializado'}</p>
                    <p className="text-xs text-[#8C7E6A]">Sesiones personalizadas de alta gama</p>
                  </td>
                  <td className="py-6 text-center text-[#4A4238]">{item.quantity}</td>
                  <td className="py-6 text-right text-[#4A4238]">${item.price.toLocaleString()}</td>
                  <td className="py-6 text-right font-bold text-[#2D241E]">
                    ${(item.price * item.quantity).toLocaleString()}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Summary */}
      <div className="flex justify-end mb-12">
        <div className="w-64 space-y-3">
          <div className="flex justify-between text-sm">
            <span className="text-[#8C7E6A]">Subtotal</span>
            <span className="text-[#4A4238]">${data.total.toLocaleString()}</span>
          </div>
          <div className="flex justify-between text-xl font-serif font-bold border-t-2 border-[#D4AF37] pt-3">
            <span className="text-[#2D241E]">TOTAL</span>
            <span className="text-[#D4AF37]">${data.total.toLocaleString()}</span>
          </div>
        </div>
      </div>

      {/* Notes */}
      <div className="grid grid-cols-2 gap-12 pt-12 border-t border-[rgba(212,175,55,0.2)]">
        <div className="space-y-4">
          <h4 className="text-xs font-bold text-[#D4AF37] uppercase tracking-widest">Notas Importantes</h4>
          <ul className="text-xs text-[#8C7E6A] space-y-2 list-disc pl-4">
            <li>Tratamiento adaptado según evolución clínica.</li>
            <li>Se recomienda completar el ciclo de sesiones para resultados óptimos.</li>
            <li>Este programa es personal e intransferible.</li>
            <li>Validez de la cotización: 15 días.</li>
          </ul>
        </div>
        <div className="text-right space-y-6">
          <div className="inline-block bg-[#D4AF37] text-white px-6 py-3 rounded-xl font-bold text-sm shadow-lg shadow-[rgba(212,175,55,0.2)]">
            Agenda tu cita hoy vía WhatsApp
          </div>
          <p className="text-[10px] text-[#8C7E6A] italic">
            "Tu bienestar es nuestra mayor exclusividad"
          </p>
        </div>
      </div>

      {/* Sutil Image Placeholder (Elegant Curve) */}
      <div className="absolute bottom-0 right-0 opacity-5 pointer-events-none">
        <img 
          src="https://picsum.photos/seed/aesthetic/400/600" 
          alt="Aesthetic" 
          className=""
          referrerPolicy="no-referrer"
        />
      </div>
    </div>
  );
}
