'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
import { Info } from 'lucide-react';
import { ADMIN_ROUTES } from '@/shared/constants/routes';
import { PERMISSION_ACTIONS, permissionCode, type PermissionCode } from '@/shared/constants/permissions';
import { Button } from '@/shared/ui/button';
import { Skeleton } from '@/shared/ui/states';
import { useAdminMutation } from '@/features/admin/shared/application/use-admin-mutation';
import { columnState, isValidCell, normalizeCodes, RESOURCES, rowState, toggleCell, toggleColumn, toggleRow } from '@/features/admin/shared/domain/permission-matrix';
import { PageHeader } from '@/features/admin/shared/ui/page-header';
import { ADMIN_ERROR_KEYS } from '../domain/admin-account';
import { adminRepository, adminsKey } from '../infrastructure/admin.repository';

/** /admin/admins/[id]/permissions — resource × action matrix; write/export auto-ticks read (nko-auth §3). */
export function PermissionsView({ id }: { id: string }) {
  const t = useTranslations('admin');
  const q = useQuery({ queryKey: [...adminsKey, id], queryFn: () => adminRepository.get(id) });
  const [codes, setCodes] = useState<Set<PermissionCode>>(new Set());
  useEffect(() => { if (q.data) setCodes(new Set(q.data.permissions)); }, [q.data]);
  const save = useAdminMutation(() => adminRepository.setPermissions(id, normalizeCodes(codes)), {
    success: t('permissions.saved'), invalidate: [adminsKey], errorText: (c) => (ADMIN_ERROR_KEYS[c] ? t(`admins.${ADMIN_ERROR_KEYS[c]}`) : undefined),
  });
  const a = q.data;
  const dirty = !!a && normalizeCodes(codes).join() !== normalizeCodes(a.permissions).join();

  return (
    <>
      <PageHeader title={t('permissions.title', { name: a?.fullName ?? '…' })}
        crumb={<><Link href={ADMIN_ROUTES.admins}>{t('nav.admins')}</Link> / {a?.email ?? ''}</>}
        actions={a?.role === 'admin' && <><Button variant="outline" size="sm" asChild><Link href={ADMIN_ROUTES.admins}>{t('common.cancel')}</Link></Button><Button size="sm" loading={save.isPending} disabled={!dirty} onClick={() => save.mutate(undefined)}>{t('permissions.save')}</Button></>} />
      {!a ? <Skeleton style={{ height: 360 }} /> : a.role === 'super_admin' ? (
        <div className="card row small" style={{ padding: '12px 14px', background: 'var(--info-soft)', borderColor: 'transparent' }}><Info className="i" aria-hidden /><span>{t('permissions.isSuper', { name: a.fullName })}</span></div>
      ) : (
        <>
          <div className="card row small" style={{ padding: '12px 14px', marginBottom: 14, background: 'var(--info-soft)', borderColor: 'transparent' }}><Info className="i" aria-hidden /><span>{t('permissions.info', { email: a.email })}</span></div>
          <div className="card">
            <div className="tscroll" style={{ border: 'none', borderRadius: 0 }}>
              <table className="t matrix">
                <thead>
                  <tr>
                    <th>{t('permissions.colScreen')}</th>
                    {PERMISSION_ACTIONS.map((act) => (
                      <th key={act}>
                        <label className="row" style={{ justifyContent: 'center', gap: 6 }}>
                          <input type="checkbox" aria-label={t('permissions.selectAllCol', { action: t(`permissions.actions.${act}`) })} checked={columnState(codes, act)} onChange={(e) => setCodes(toggleColumn(codes, act, e.target.checked))} />
                          {t(`permissions.actions.${act}`)}
                        </label>
                      </th>
                    ))}
                    <th>{t('permissions.colAll')}</th>
                  </tr>
                </thead>
                <tbody>
                  {RESOURCES.map((r) => (
                    <tr key={r}>
                      <td><b>{t(`permissions.resources.${r}`)}</b><div className="xs muted"><code>{r}</code></div></td>
                      {PERMISSION_ACTIONS.map((act) => (
                        <td key={act}>
                          {isValidCell(r, act)
                            ? <input type="checkbox" aria-label={`${t(`permissions.resources.${r}`)} · ${t(`permissions.actions.${act}`)}`} checked={codes.has(permissionCode(r, act))} onChange={(e) => setCodes(toggleCell(codes, r, act, e.target.checked))} />
                            : <span className="muted" aria-hidden>—</span>}
                        </td>
                      ))}
                      <td><input type="checkbox" aria-label={`${t(`permissions.resources.${r}`)} · ${t('permissions.colAll')}`} checked={rowState(codes, r)} onChange={(e) => setCodes(toggleRow(codes, r, e.target.checked))} /></td>
                    </tr>
                  ))}
                  <tr><td><b>{t('permissions.superOnlyRow')}</b><div className="xs muted">/admin/admins</div></td><td colSpan={6} className="small muted" style={{ textAlign: 'left' }}>{t('permissions.superOnlyNote')}</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </>
  );
}
