'use client';
import { useState } from 'react';
import { useLocale } from 'next-intl';
import { normalizePhone, type LeadContext, type LeadFormValues, type SubmitLeadResult } from '../domain/lead';
import { leadRepository } from '../infrastructure/lead.repository';
import { localContactStorage } from '../infrastructure/local-contact.storage';
import type { ContactStorage } from './contact-storage';

/** Use case: submit a lead, then remember the contact (guests only, after consent). */
export function useSubmitLead(ctx: LeadContext, opts: { rememberContact: boolean; storage?: ContactStorage }) {
  const locale = useLocale();
  const storage = opts.storage ?? localContactStorage;
  const [pending, setPending] = useState(false);

  async function submit(v: LeadFormValues): Promise<SubmitLeadResult> {
    setPending(true);
    try {
      const result = await leadRepository.submit({
        fullName: v.fullName.trim(),
        phone: normalizePhone(v.phone),
        track: ctx.servicePackage?.track ?? v.track,
        studyLevel: v.studyLevel,
        visaType: v.visaType,
        consent: true,
        source: ctx.source,
        servicePackageId: ctx.servicePackage?.id,
        schoolIds: ctx.schools?.map((s) => s.id),
        postId: ctx.post?.id,
      }, locale);
      if (opts.rememberContact) storage.save({ name: v.fullName.trim(), phone: v.phone.trim() });
      return result;
    } finally {
      setPending(false);
    }
  }
  return { submit, pending };
}
