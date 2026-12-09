import {
  BarChart3,
  CalendarClock,
  Car,
  ClipboardList,
  Columns3,
  FileSpreadsheet,
  LayoutDashboard,
  Package,
  ShieldCheck,
  Stethoscope,
  Users,
} from 'lucide-react';

export const MENU_ITEMS = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard, section: 'Principal' },
  { path: '/clientes', label: 'Clientes', icon: Users, section: 'Gestión' },
  { path: '/vehiculos', label: 'Vehículos', icon: Car, section: 'Gestión' },
  { path: '/citas', label: 'Citas', icon: CalendarClock, section: 'Gestión' },
  { path: '/ods', label: 'Órdenes de servicio', icon: ClipboardList, section: 'Operaciones' },
  { path: '/kanban', label: 'Kanban', icon: Columns3, section: 'Operaciones' },
  { path: '/diagnosticos', label: 'Diagnósticos', icon: Stethoscope, section: 'Operaciones' },
  { path: '/cotizaciones', label: 'Cotizaciones', icon: FileSpreadsheet, section: 'Operaciones' },
  { path: '/inventario', label: 'Inventario', icon: Package, section: 'Logística' },
  { path: '/usuarios', label: 'Usuarios', icon: ShieldCheck, section: 'Administración' },
  { path: '/reportes', label: 'Reportes', icon: BarChart3, section: 'Administración' },
];
