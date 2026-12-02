import { Inject, Injectable } from '@nestjs/common';
import { Transactional } from '@nestjs-cls/transactional';
import { Readable } from 'node:stream';
import { Actor } from '../../../shared/domain/actor';
import { AuditAction, Locale, Track } from '../../../shared/domain/constants/enums';
import { EXPORT_MAX_ROWS } from '../../../shared/domain/constants/limits';
import { NotFoundError, ValidationError } from '../../../shared/domain/domain-error';
import { AUDIT_LOGGER, AuditLogger } from '../../../shared/application/ports/audit-logger.port';
import { SPREADSHEET_EXPORTER, SpreadsheetColumn, SpreadsheetExporter } from '../../../shared/application/ports/spreadsheet-exporter.port';
import { Paginated } from '../../../shared/application/paginated';
import { GetSchoolCardsUseCase } from '../../schools/application/use-cases/public-schools.use-cases';
import { SchoolCard } from '../../schools/application/school.read-models';
import { normalizePhone } from '../../leads/domain/lead';
import {
  FAVORITE_REPOSITORY, FavoriteRepository, PROFILE_REPOSITORY, ProfileRepository, ProfileView, StudentFilter, StudentListItem,
} from './student.ports';

export interface UpdateMyProfileInput {
  fullName?: string;
  phone?: string | null;
  profileType?: Track;
  preferredLocale?: Locale;
}

@Injectable()
export class MyProfileUseCase {
  constructor(@Inject(PROFILE_REPOSITORY) private readonly profiles: ProfileRepository) {}

  async get(actor: Actor): Promise<ProfileView> {
    const p = await this.profiles.findById(actor.id);
    if (!p) throw new NotFoundError('profile', actor.id);
    return p;
  }

  async update(actor: Actor, input: UpdateMyProfileInput): Promise<ProfileView> {
    const data: UpdateMyProfileInput = { ...input };
    if (input.fullName !== undefined) {
      data.fullName = input.fullName.trim();
      if (data.fullName.length < 2) throw new ValidationError('Full name is required', { field: 'fullName' });
    }
    if (input.phone !== undefined) {
      data.phone = input.phone?.trim() || null;
      if (data.phone) normalizePhone(data.phone); // validate format, keep what the user typed
    }
    await this.profiles.update(actor.id, data);
    return this.get(actor);
  }

  /** First login / Google sign-up must choose the profile type before using account pages. */
  async completeOnboarding(actor: Actor, profileType: Track, fullName?: string): Promise<ProfileView> {
    await this.profiles.update(actor.id, { profileType, ...(fullName?.trim() ? { fullName: fullName.trim() } : {}) });
    await this.profiles.touchLogin(actor.id, new Date());
    return this.get(actor);
  }
}

@Injectable()
export class FavoriteSchoolsUseCase {
  constructor(
    @Inject(FAVORITE_REPOSITORY) private readonly favorites: FavoriteRepository,
    private readonly cards: GetSchoolCardsUseCase,
  ) {}

  async list(actor: Actor, locale: Locale): Promise<SchoolCard[]> {
    return this.cards.execute(await this.favorites.listSchoolIds(actor.id), locale);
  }

  async ids(actor: Actor): Promise<string[]> {
    return this.favorites.listSchoolIds(actor.id);
  }

  async add(actor: Actor, schoolId: string): Promise<void> {
    const ok = await this.favorites.filterPublished([schoolId]);
    if (!ok.length) throw new NotFoundError('school', schoolId);
    await this.favorites.add(actor.id, ok); // idempotent
  }

  remove(actor: Actor, schoolId: string): Promise<void> {
    return this.favorites.remove(actor.id, schoolId);
  }

  /** Guest list from the browser → account, one transaction, duplicates ignored. */
  @Transactional()
  async merge(actor: Actor, schoolIds: string[]): Promise<string[]> {
    const ok = await this.favorites.filterPublished([...new Set(schoolIds)]);
    if (ok.length) await this.favorites.add(actor.id, ok);
    return this.favorites.listSchoolIds(actor.id);
  }
}

const TRACK_LABEL = { STUDY_FROM_VN: 'Du học từ VN', MAJOR_IN_KR: 'Lên chuyên ngành tại HQ' } as const;
const STUDENT_COLUMNS: readonly SpreadsheetColumn<StudentListItem>[] = [
  { header: 'Ngày đăng ký', width: 20, value: (s) => s.createdAt },
  { header: 'Họ và tên', width: 26, value: (s) => s.fullName },
  { header: 'Email', width: 30, value: (s) => s.email },
  { header: 'SĐT', width: 16, value: (s) => s.phone },
  { header: 'Loại hồ sơ', width: 24, value: (s) => (s.profileType ? TRACK_LABEL[s.profileType] : '') },
  { header: 'Ngôn ngữ', width: 10, value: (s) => s.preferredLocale.toUpperCase() },
  { header: 'Trường yêu thích', width: 16, value: (s) => s.favoriteCount },
  { header: 'Yêu cầu tư vấn', width: 16, value: (s) => s.leadCount },
  { header: 'Trạng thái', width: 12, value: (s) => (s.isLocked ? 'Đã khoá' : 'Hoạt động') },
  { header: 'Đăng nhập gần nhất', width: 20, value: (s) => s.lastLoginAt },
];

@Injectable()
export class AdminStudentsUseCase {
  constructor(
    @Inject(PROFILE_REPOSITORY) private readonly profiles: ProfileRepository,
    @Inject(AUDIT_LOGGER) private readonly audit: AuditLogger,
    @Inject(SPREADSHEET_EXPORTER) private readonly exporter: SpreadsheetExporter,
  ) {}

  list(filter: StudentFilter): Promise<Paginated<StudentListItem>> {
    return this.profiles.listStudents(filter);
  }

  async get(id: string): Promise<ProfileView> {
    const p = await this.profiles.findById(id);
    if (!p || p.role !== 'student') throw new NotFoundError('student', id);
    return p;
  }

  @Transactional()
  async setLocked(id: string, isLocked: boolean, actor: Actor): Promise<void> {
    const p = await this.get(id);
    await this.profiles.setLocked(id, isLocked);
    await this.audit.record({
      actor, action: AuditAction.UPDATE, resource: 'student', resourceId: id,
      summary: `${isLocked ? 'Khoá' : 'Mở khoá'} học viên ${p.email}`, before: { isLocked: p.isLocked }, after: { isLocked },
    });
  }

  async export(filter: Omit<StudentFilter, 'page' | 'pageSize'>, actor: Actor): Promise<Readable> {
    await this.recordExport(filter, actor);
    return this.exporter.export('Hoc vien', STUDENT_COLUMNS, this.profiles.iterateStudents(filter, EXPORT_MAX_ROWS));
  }

  @Transactional()
  private async recordExport(filter: Omit<StudentFilter, 'page' | 'pageSize'>, actor: Actor): Promise<void> {
    const { total } = await this.profiles.listStudents({ ...filter, page: 1, pageSize: 1 });
    const rows = Math.min(total, EXPORT_MAX_ROWS);
    await this.audit.record({
      actor, action: AuditAction.EXPORT, resource: 'student', summary: `Xuất Excel ${rows} học viên`,
      after: { filter: JSON.parse(JSON.stringify(filter)), rows },
    });
  }
}
