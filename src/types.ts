export interface SaaSPlan {
  id: string;
  name: string;
  price: number;
  features: string[];
  maxClients: number;
  maxServices: number;
  maxAppointmentsPerMonth: number;
  createdAt: any;
}

export interface Clinic {
  id: string;
  name: string;
  ownerUid: string;
  status: 'pending' | 'active' | 'suspended';
  planId: string;
  createdAt: any;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  clinicId: string;
  role: 'superadmin' | 'admin' | 'specialist';
  status: 'active' | 'inactive';
  createdAt: any;
}

export interface Client {
  id: string;
  clinicId: string;
  name: string;
  phone: string;
  email?: string;
  notes?: string;
  photos?: string[];
  status: 'active' | 'in-treatment' | 'inactive';
  createdAt: any;
}

export interface Service {
  id: string;
  clinicId: string;
  name: string;
  price: number;
  duration: number;
  type: 'service' | 'program';
  sessionsCount?: number;
  createdAt: any;
}

export interface Appointment {
  id: string;
  clinicId: string;
  clientId: string;
  serviceId: string;
  date: string;
  time: string;
  specialist: string;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  notes?: string;
  reminderSent?: boolean;
  createdAt: any;
}

export interface QuoteItem {
  serviceId: string;
  quantity: number;
  price: number;
  discount: number;
}

export interface Quote {
  id: string;
  clinicId: string;
  clientId: string;
  items: QuoteItem[];
  total: number;
  status: 'pending' | 'sent' | 'approved' | 'rejected' | 'converted';
  convertedToInvoiceId?: string;
  createdAt: any;
}

export interface InvoiceItem {
  serviceId: string;
  quantity: number;
  price: number;
}

export interface Invoice {
  id: string;
  clinicId: string;
  clientId: string;
  items: InvoiceItem[];
  total: number;
  paymentMethod: 'cash' | 'transfer' | 'card';
  status: 'paid' | 'pending';
  quoteId?: string;
  createdAt: any;
}

export interface SessionRecord {
  id: string;
  clinicId: string;
  clientId: string;
  appointmentId?: string;
  serviceId: string;
  date: any;
  notes?: string;
  sessionNumber: number;
  totalSessions: number;
  createdAt: any;
}

export interface SystemNotification {
  id: string;
  clinicId: string;
  type: 'new_client' | 'appointment_confirmed' | 'system_alert';
  title: string;
  message: string;
  read: boolean;
  targetId?: string;
  createdAt: any;
}

export interface ClinicConfig {
  clinicId: string;
  name: string;
  logoUrl?: string;
  whatsappNumber?: string;
  emailNotifications?: string;
  updatedAt: any;
}
