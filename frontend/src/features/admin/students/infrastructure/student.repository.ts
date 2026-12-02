'use client';
import { browserApi } from '@/shared/api/browser-api';
import { API_ROUTES } from '@/shared/constants/api-routes';
import { ADMIN_PAGE_SIZE } from '@/shared/constants/limits';
import type { StudentFilterParams, StudentListItem } from '../domain/student-admin';

export const studentQuery = (p: StudentFilterParams) => ({ keyword: p.keyword, profileType: p.profileType, isLocked: p.isLocked });

export const studentRepository = {
  list: (p: StudentFilterParams, page: number) => browserApi<StudentListItem[]>(API_ROUTES.admin.students, { query: { ...studentQuery(p), page, pageSize: ADMIN_PAGE_SIZE } }),
  setLocked: async (id: string, isLocked: boolean) => { await browserApi(API_ROUTES.admin.studentLock(id), { method: 'PATCH', body: { isLocked } }); },
};
export const studentsKey = ['admin', 'students'] as const;
