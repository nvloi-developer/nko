import { Inject, Injectable } from '@nestjs/common';
import { DOSSIER_UNDO_WINDOW_MS } from '../../../shared/domain/constants/limits';
import { formatIntake, renderTemplate } from '../domain/dossier';
import { DOSSIER_REPOSITORY, DossierCore, DossierRepository } from './dossier.ports';

/**
 * Queues dossier emails in the outbox (same transaction as the change). They leave after the undo window,
 * so a wrong move can be taken back before the student sees anything.
 */
@Injectable()
export class DossierMailer {
  constructor(@Inject(DOSSIER_REPOSITORY) private readonly repo: DossierRepository) {}

  async queue(d: DossierCore, tpl: { subject: string; body: string }, statusName: string, eventId: bigint | null, now: Date): Promise<boolean> {
    if (!d.email) return false;
    const consultant = await this.repo.staffContact(d.assigneeId);
    const vars = {
      ten_hoc_vien: d.fullName,
      ma_ho_so: d.code,
      trang_thai: statusName,
      tu_van_vien: consultant?.fullName ?? 'NKO',
      sdt_tu_van: consultant?.phone ?? '',
      truong: d.schoolName ?? '',
      ky_nhap_hoc: formatIntake(d.intakeYear, d.intakeMonth),
    };
    await this.repo.queueEmail({
      dossierId: d.id, eventId, toEmail: d.email,
      subject: renderTemplate(tpl.subject, vars), body: renderTemplate(tpl.body, vars),
      sendAfter: new Date(now.getTime() + DOSSIER_UNDO_WINDOW_MS),
    });
    return true;
  }

  /** NEED_MORE / WITHDRAWN templates (not tied to a status). */
  async queueTemplate(d: DossierCore, key: string, statusName: string, eventId: bigint | null, now: Date): Promise<boolean> {
    const tpl = await this.repo.emailTemplate(key);
    if (!tpl?.enabled) return false;
    return this.queue(d, tpl, statusName, eventId, now);
  }
}
