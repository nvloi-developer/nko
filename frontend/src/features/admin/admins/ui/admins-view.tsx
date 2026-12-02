'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
import { Copy, Edit3, KeyRound, Lock, Plus } from 'lucide-react';
import { ADMIN_ROUTES } from '@/shared/constants/routes';
import { formatDateTime } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { Field } from '@/shared/ui/field';
import { useToast } from '@/shared/ui/toast';
import { useAdminSession } from '@/features/admin/shared/application/admin-session-provider';
import { useAdminMutation } from '@/features/admin/shared/application/use-admin-mutation';
import { ALL_CODES } from '@/features/admin/shared/domain/permission-matrix';
import { DataTable, type ColumnDef } from '@/features/admin/shared/ui/data-table';
import { PageHeader } from '@/features/admin/shared/ui/page-header';
import { Toggle } from '@/features/admin/shared/ui/toggle';
import { ADMIN_ERROR_KEYS, ADMIN_ROLES, createAdminSchema, editAdminSchema, generateTempPassword, type AdminAccount, type CreateAdminValues, type EditAdminValues } from '../domain/admin-account';
import { adminRepository, adminsKey } from '../infrastructure/admin.repository';

function useAdminErrorText() {
  const t = useTranslations('admin.admins');
  return (code: string) => (ADMIN_ERROR_KEYS[code] ? t(ADMIN_ERROR_KEYS[code]) : undefined);
}

/** /admin/admins (super_admin only): list, create with temp password, edit, lock, reset password, go to permissions. */
export function AdminsView() {
  const t = useTranslations('admin');
  const { session } = useAdminSession();
  const errorText = useAdminErrorText();
  const [editing, setEditing] = useState<AdminAccount | 'new' | null>(null);
  const [resetting, setResetting] = useState<AdminAccount | null>(null);
  const q = useQuery({ queryKey: adminsKey, queryFn: adminRepository.list });
  const lock = useAdminMutation(({ a, v }: { a: AdminAccount; v: boolean }) => adminRepository.setLocked(a.id, v), {
    success: (_r, { v }) => (v ? t('admins.lockedToast') : t('admins.unlockedToast')), invalidate: [adminsKey], errorText,
  });

  const columns: ColumnDef<AdminAccount, unknown>[] = [
    { id: 'name', header: t('admins.colName'), cell: ({ row }) => <><b>{row.original.fullName}</b>{row.original.id === session?.id && <> <span className="badge b-info">{t('shell.you')}</span></>}</> },
    { id: 'email', header: t('admins.colEmail'), cell: ({ row }) => row.original.email },
    { id: 'role', header: t('admins.colRole'), cell: ({ row }) => <span className={`badge ${row.original.role === 'super_admin' ? 'b-brand' : ''}`}>{t(`roles.${row.original.role}`)}</span> },
    { id: 'perms', header: t('admins.colPerms'), cell: ({ row }) => (row.original.role === 'super_admin' ? t('admins.allPerms') : `${row.original.permissions.length} / ${ALL_CODES.length}`) },
    { id: 'login', header: t('admins.colLastLogin'), meta: { className: 'small' }, cell: ({ row }) => (row.original.lastLoginAt ? formatDateTime(row.original.lastLoginAt) : <span className="muted">{t('admins.never')}</span>) },
    {
      id: 'active', header: t('admins.colActive'), cell: ({ row }) => {
        const self = row.original.id === session?.id;
        return <Toggle checked={!row.original.isLocked} label={t('admins.colActive')} disabled={self || lock.isPending} title={self ? t('admins.selfLock') : undefined} onChange={(on) => lock.mutate({ a: row.original, v: !on })} />;
      },
    },
    {
      id: 'actions', header: '', cell: ({ row }) => (
        <div className="row" style={{ gap: 4 }}>
          {row.original.role === 'admin' && <Button variant="dark" size="xs" asChild><Link href={ADMIN_ROUTES.adminPermissions(row.original.id)}><KeyRound className="i" aria-hidden /> {t('admins.permissions')}</Link></Button>}
          <Button variant="outline" size="xs" aria-label={t('common.edit')} onClick={() => setEditing(row.original)}><Edit3 className="i" /></Button>
          <Button variant="outline" size="xs" onClick={() => setResetting(row.original)}><Lock className="i" aria-hidden /> {t('admins.tempPassword')}</Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title={t('admins.title')} crumb={t('admins.crumb')} actions={<Button size="sm" onClick={() => setEditing('new')}><Plus className="i" aria-hidden /> {t('admins.add')}</Button>} />
      <div className="card"><DataTable columns={columns} data={q.data} loading={q.isPending} error={q.isError} onRetry={() => void q.refetch()} rowKey={(r) => r.id} /></div>
      <p className="xs muted mt8">{t('admins.note')}</p>
      {editing === 'new' && <CreateAdminDialog onClose={() => setEditing(null)} />}
      {editing && editing !== 'new' && <EditAdminDialog admin={editing} onClose={() => setEditing(null)} />}
      {resetting && <ResetPasswordDialog admin={resetting} onClose={() => setResetting(null)} />}
    </>
  );
}

function PasswordInput({ value, onChange, error }: { value: string; onChange: (v: string) => void; error?: string }) {
  const t = useTranslations('admin.admins');
  const toast = useToast();
  return (
    <Field label={t('password')} hint={t('passwordHint')} error={error}>
      <div className="row" style={{ gap: 6 }}>
        <input className="inp" style={{ fontFamily: 'monospace' }} value={value} onChange={(e) => onChange(e.target.value)} autoComplete="new-password" />
        <Button variant="outline" size="xs" onClick={() => onChange(generateTempPassword())}>{t('generate')}</Button>
        <Button variant="outline" size="xs" aria-label={t('copy')} onClick={() => void navigator.clipboard.writeText(value).then(() => toast.show(t('copied'), 'success'))}><Copy className="i" /></Button>
      </div>
    </Field>
  );
}

function CreateAdminDialog({ onClose }: { onClose: () => void }) {
  const t = useTranslations('admin');
  const router = useRouter();
  const errorText = useAdminErrorText();
  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<CreateAdminValues>({
    resolver: zodResolver(createAdminSchema), defaultValues: { fullName: '', email: '', phone: '', password: generateTempPassword(), role: 'admin' },
  });
  const create = useAdminMutation((v: CreateAdminValues) => adminRepository.create({ ...v, phone: v.phone || null, permissions: [] }), {
    success: t('admins.created'), invalidate: [adminsKey], errorText,
    onSuccess: (r, v) => { onClose(); if (v.role === 'admin') router.push(ADMIN_ROUTES.adminPermissions(r.id)); },
  });
  const err = (m?: string) => (m ? t(`admins.${m}` as 'admins.errEmail') : undefined);
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()} title={t('admins.dialogNew')} closeLabel={t('common.close')}
      footer={<><Button variant="outline" size="sm" onClick={onClose}>{t('common.cancel')}</Button><Button size="sm" loading={create.isPending} onClick={handleSubmit((v) => create.mutate(v))}>{t('admins.saveAndGrant')}</Button></>}>
      <form onSubmit={handleSubmit((v) => create.mutate(v))} noValidate>
        <Field label={t('admins.fullName')} error={err(errors.fullName?.message)}><input className="inp" placeholder={t('admins.fullNamePh')} {...register('fullName')} /></Field>
        <Field label={t('admins.email')} error={err(errors.email?.message)}><input className="inp" type="email" placeholder={t('admins.emailPh')} autoComplete="off" {...register('email')} /></Field>
        <Field label={t('admins.phone')}><input className="inp" type="tel" {...register('phone')} /></Field>
        <PasswordInput value={watch('password')} onChange={(v) => setValue('password', v, { shouldValidate: true })} error={err(errors.password?.message)} />
        <Field label={t('admins.role')}><select className="inp" {...register('role')}>{ADMIN_ROLES.map((r) => <option key={r} value={r}>{t(`roles.${r}`)}</option>)}</select></Field>
        <p className="xs muted">{t('admins.newNote')}</p>
        <button type="submit" hidden />
      </form>
    </Dialog>
  );
}

function EditAdminDialog({ admin, onClose }: { admin: AdminAccount; onClose: () => void }) {
  const t = useTranslations('admin');
  const errorText = useAdminErrorText();
  const { register, handleSubmit, formState: { errors } } = useForm<EditAdminValues>({
    resolver: zodResolver(editAdminSchema), defaultValues: { fullName: admin.fullName, phone: admin.phone ?? '', role: admin.role === 'super_admin' ? 'super_admin' : 'admin' },
  });
  const save = useAdminMutation((v: EditAdminValues) => adminRepository.update(admin.id, { ...v, phone: v.phone || null, isLocked: admin.isLocked }), { success: t('common.saved'), invalidate: [adminsKey], onSuccess: onClose, errorText });
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()} title={t('admins.dialogEdit')} closeLabel={t('common.close')}
      footer={<><Button variant="outline" size="sm" onClick={onClose}>{t('common.cancel')}</Button><Button size="sm" loading={save.isPending} onClick={handleSubmit((v) => save.mutate(v))}>{t('common.save')}</Button></>}>
      <form onSubmit={handleSubmit((v) => save.mutate(v))} noValidate>
        <Field label={t('admins.colEmail')}><input className="inp" value={admin.email} disabled readOnly /></Field>
        <Field label={t('admins.fullName')} error={errors.fullName && t('admins.errFullName')}><input className="inp" {...register('fullName')} /></Field>
        <Field label={t('admins.phone')}><input className="inp" type="tel" {...register('phone')} /></Field>
        <Field label={t('admins.role')}><select className="inp" {...register('role')}>{ADMIN_ROLES.map((r) => <option key={r} value={r}>{t(`roles.${r}`)}</option>)}</select></Field>
        <button type="submit" hidden />
      </form>
    </Dialog>
  );
}

function ResetPasswordDialog({ admin, onClose }: { admin: AdminAccount; onClose: () => void }) {
  const t = useTranslations('admin');
  const [pw, setPw] = useState(generateTempPassword);
  const reset = useAdminMutation(() => adminRepository.resetPassword(admin.id, pw), { success: t('admins.resetDone'), onSuccess: onClose });
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()} title={t('admins.resetT', { name: admin.fullName })} closeLabel={t('common.close')}
      footer={<><Button variant="outline" size="sm" onClick={onClose}>{t('common.cancel')}</Button><Button size="sm" loading={reset.isPending} disabled={pw.length < 8} onClick={() => reset.mutate(undefined)}>{t('common.save')}</Button></>}>
      <p className="small muted" style={{ marginBottom: 12 }}>{t('admins.resetD')}</p>
      <PasswordInput value={pw} onChange={setPw} error={pw.length < 8 ? t('admins.errPassword') : undefined} />
    </Dialog>
  );
}
