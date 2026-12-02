import { BarChart3, BookOpen, Box, History, Inbox, MapPin, School, Shield, Users, type LucideIcon } from 'lucide-react';
import type { AdminNavIcon } from '../domain/admin-nav';

export const NAV_ICONS: Record<AdminNavIcon, LucideIcon> = {
  chart: BarChart3, school: School, book: BookOpen, pin: MapPin, box: Box, inbox: Inbox, users: Users, history: History, shield: Shield,
};
