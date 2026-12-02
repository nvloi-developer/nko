import { SubmitLeadUseCase } from './lead.use-cases';
import { LeadContact, LeadRepository, NewInterest } from './lead.ports';
import { LeadStatus } from '../../../shared/domain/constants/enums';

jest.mock('@nestjs-cls/transactional', () => ({ Transactional: () => () => undefined }));

class InMemoryLeadRepository implements Partial<LeadRepository> {
  leads: { id: string; phoneNormalized: string; status: LeadStatus; lastInterestAt: Date; contact: LeadContact }[] = [];
  interests: (NewInterest & { leadId: string })[] = [];
  locks: string[] = [];
  async lockPhone(p: string) { this.locks.push(p); }
  async findLatestByPhone(p: string) {
    return [...this.leads].reverse().find((l) => l.phoneNormalized === p) ?? null;
  }
  async create(contact: LeadContact, _s: unknown, _c: Date, _u: unknown, at: Date) {
    const id = `lead-${this.leads.length + 1}`;
    this.leads.push({ id, phoneNormalized: contact.phoneNormalized, status: 'NEW', lastInterestAt: at, contact });
    return id;
  }
  async mergeContact(id: string, contact: LeadContact, _c: Date, _u: unknown, at: Date) {
    const l = this.leads.find((x) => x.id === id)!;
    l.contact = contact;
    l.lastInterestAt = at;
  }
  async addInterests(leadId: string, list: NewInterest[]) { this.interests.push(...list.map((i) => ({ ...i, leadId }))); }
  async findInvalidTargets() { return []; }
}

const base = { fullName: 'Nguyễn An', phone: '0912345678', track: 'STUDY_FROM_VN' as const, studyLevel: 'LANGUAGE' as const, consent: true, locale: 'vi' as const };

describe('SubmitLeadUseCase', () => {
  let repo: InMemoryLeadRepository;
  let now: Date;
  let uc: SubmitLeadUseCase;
  beforeEach(() => {
    repo = new InMemoryLeadRepository();
    now = new Date('2026-12-02T10:00:00Z');
    uc = new SubmitLeadUseCase(repo as unknown as LeadRepository, { now: () => now });
  });

  it('creates a new lead with D-4 derived from the language level and locks the phone', async () => {
    const r = await uc.execute({ ...base, source: 'HOME_HERO' }, null);
    expect(r.merged).toBe(false);
    expect(repo.leads[0].contact.visaType).toBe('D4');
    expect(repo.locks).toEqual(['+84912345678']);
  });

  it('merges a second submit within 7 days into the same lead', async () => {
    await uc.execute({ ...base, source: 'HOME_HERO' }, null);
    now = new Date('2026-12-05T10:00:00Z');
    const r = await uc.execute({ ...base, phone: '+84 912 345 678', source: 'SERVICE_PACKAGE', servicePackageId: 'p1' }, null);
    expect(r.merged).toBe(true);
    expect(repo.leads).toHaveLength(1);
    expect(repo.interests).toHaveLength(2);
  });

  it('opens a new lead after 7 days or when the previous one is closed', async () => {
    await uc.execute({ ...base, source: 'HOME_HERO' }, null);
    now = new Date('2026-12-12T10:00:00Z');
    expect((await uc.execute({ ...base, source: 'HOME_HERO' }, null)).merged).toBe(false);
    repo.leads[1].status = 'CLOSED';
    expect((await uc.execute({ ...base, source: 'HOME_HERO' }, null)).merged).toBe(false);
    expect(repo.leads).toHaveLength(3);
  });

  it('creates one interest per compared school', async () => {
    await uc.execute({ ...base, source: 'SCHOOL_COMPARE', schoolIds: ['a', 'b', 'c'] }, null);
    expect(repo.interests.map((i) => i.schoolId)).toEqual(['a', 'b', 'c']);
  });

  it('keeps a visa the user changed manually and requires consent', async () => {
    await uc.execute({ ...base, visaType: 'D2', source: 'HOME_HERO' }, null);
    expect(repo.leads[0].contact.visaType).toBe('D2');
    await expect(uc.execute({ ...base, consent: false, source: 'HOME_HERO' }, null)).rejects.toThrow('Consent');
  });
});
