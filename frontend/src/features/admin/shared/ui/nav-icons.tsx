import { BarChart3, BookOpen, Box, Files, FolderOpen, History, Inbox, MapPin, Newspaper, School, Settings, Shield, SlidersHorizontal, Tag, Users, type LucideIcon } from 'lucide-react';
import type { AdminNavIcon } from '../domain/admin-nav';

export const NAV_ICONS: Record<AdminNavIcon, LucideIcon> = {
  chart: BarChart3, school: School, book: BookOpen, pin: MapPin, box: Box, inbox: Inbox, folder: FolderOpen, users: Users, sliders: SlidersHorizontal, files: Files, history: History, shield: Shield, news: Newspaper, tag: Tag, settings: Settings,
};
