"use client";

import { startTransition, useActionState, useState } from "react";
import { saveTherapistProfile, type AccountFormState, type ProfileInput } from "@/app/panel/actions";
import { FieldError, inputClass, SubmitButton } from "@/components/admin/ui";
import { AccentPicker, BackgroundFields, PhotoField, ScheduleEditor, splitLines } from "@/components/therapists/ProfileFields";
import type { AdminTherapist } from "@/lib/types";
import { Alert, panelCard } from "./ui";

export function TherapistProfileForm({ profile }: { profile: AdminTherapist }) {
  const [state, save, pending] = useActionState<AccountFormState, ProfileInput>(saveTherapistProfile, {});
  const errors = state.fieldErrors ?? {};

  const [photoUrl, setPhotoUrl] = useState(profile.photoUrl ?? "");
  const [shortBio, setShortBio] = useState(profile.shortBio);
  const [bio, setBio] = useState(profile.bio);
  const [specialties, setSpecialties] = useState(profile.specialties);
  const [approaches, setApproaches] = useState(profile.approaches);
  const [languages, setLanguages] = useState(profile.languages);
  const [education, setEducation] = useState(profile.education.join("\n"));
  const [years, setYears] = useState(String(profile.yearsOfExperience));
  const [sessionMinutes, setSessionMinutes] = useState(String(profile.sessionMinutes));
  const [sessionFee, setSessionFee] = useState(profile.sessionFee ? String(profile.sessionFee) : "");
  const [offersOnline, setOffersOnline] = useState(profile.offersOnline);
  const [offersInPerson, setOffersInPerson] = useState(profile.offersInPerson);
  const [accent, setAccent] = useState(profile.accent);
  const [schedule, setSchedule] = useState(profile.schedule);

  // Submitted by hand rather than with `action`, so React doesn't reset the controls after saving.
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const fee = Number(sessionFee.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/[^\d]/g, ""));
    startTransition(() =>
      save({
        photoUrl,
        shortBio,
        bio,
        specialties,
        approaches,
        languages,
        education: splitLines(education),
        yearsOfExperience: Number(years) || 0,
        sessionMinutes: Number(sessionMinutes) || 60,
        sessionFee: fee > 0 ? fee : null,
        offersOnline,
        offersInPerson,
        accent,
        schedule,
      }),
    );
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <section className={`${panelCard} space-y-4`}>
        <h2 className="font-bold">مشخصات ثبت‌شده</h2>
        <dl className="grid gap-4 text-sm sm:grid-cols-3">
          {[
            ["نام", profile.fullName],
            ["عنوان تخصصی", profile.title],
            ["پروانه یا عضویت حرفه‌ای", profile.license || "ثبت نشده"],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-muted">{label}</dt>
              <dd className="mt-1 font-bold">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="text-xs text-muted">برای تغییر این موارد با مدیر سایت تماس بگیرید.</p>
      </section>

      <section className={`${panelCard} space-y-4`}>
        <h2 className="font-bold">تصویر و رنگ کارت</h2>
        <PhotoField value={photoUrl} onChange={setPhotoUrl} uploadRoute="/api/panel/upload" />
        <FieldError messages={errors.photoUrl} />
        <AccentPicker value={accent} onChange={setAccent} />
      </section>

      <section className={`${panelCard} space-y-4`}>
        <h2 className="font-bold">معرفی</h2>
        <label className="block space-y-1.5">
          <span className="text-sm">معرفی کوتاه (روی کارت)</span>
          <textarea
            value={shortBio}
            onChange={(e) => setShortBio(e.target.value)}
            rows={2}
            maxLength={300}
            className={`${inputClass} resize-y leading-7`}
          />
          <FieldError messages={errors.shortBio} />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm">
            معرفی کامل <span className="text-muted">(Markdown)</span>
          </span>
          <textarea value={bio} onChange={(e) => setBio(e.target.value)} rows={8} className={`${inputClass} resize-y leading-7`} />
          <FieldError messages={errors.bio} />
        </label>
        <BackgroundFields
          specialties={specialties}
          onSpecialties={setSpecialties}
          approaches={approaches}
          onApproaches={setApproaches}
          languages={languages}
          onLanguages={setLanguages}
          education={education}
          onEducation={setEducation}
        />
      </section>

      <section className={`${panelCard} space-y-4`}>
        <h2 className="font-bold">جلسات</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="block space-y-1.5">
            <span className="text-sm">سابقه (سال)</span>
            <input type="number" min={0} max={60} value={years} onChange={(e) => setYears(e.target.value)} className={inputClass} />
            <FieldError messages={errors.yearsOfExperience} />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm">مدت هر نوبت (دقیقه)</span>
            <input
              type="number"
              min={15}
              max={180}
              step={5}
              value={sessionMinutes}
              onChange={(e) => setSessionMinutes(e.target.value)}
              className={inputClass}
            />
            <FieldError messages={errors.sessionMinutes} />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm">هزینه جلسه (تومان)</span>
            <input
              inputMode="numeric"
              value={sessionFee}
              onChange={(e) => setSessionFee(e.target.value)}
              placeholder="خالی = نمایش داده نشود"
              dir="ltr"
              className={`${inputClass} text-right`}
            />
            <FieldError messages={errors.sessionFee} />
          </label>
        </div>
        <div className="flex flex-wrap gap-6 text-sm">
          <label className="flex cursor-pointer items-center gap-2">
            <input type="checkbox" checked={offersOnline} onChange={(e) => setOffersOnline(e.target.checked)} className="size-4 accent-brand-600" />
            جلسه آنلاین
          </label>
          <label className="flex cursor-pointer items-center gap-2">
            <input type="checkbox" checked={offersInPerson} onChange={(e) => setOffersInPerson(e.target.checked)} className="size-4 accent-brand-600" />
            جلسه حضوری
          </label>
        </div>
        <FieldError messages={errors.offersOnline} />
      </section>

      <section className={`${panelCard} space-y-4`}>
        <div>
          <h2 className="font-bold">برنامه هفتگی</h2>
          <p className="mt-1 text-sm text-muted">
            زمان‌های قابل رزرو از این بازه‌ها ساخته می‌شوند (به وقت تهران). نوبت‌هایی که قبلاً رزرو شده‌اند تغییر نمی‌کنند.
          </p>
        </div>
        <ScheduleEditor value={schedule} onChange={setSchedule} />
        <FieldError messages={errors.schedule} />
      </section>

      <div className="space-y-3">
        {state.error && <Alert>{state.error}</Alert>}
        {state.message && <Alert tone="success">{state.message}</Alert>}
        <SubmitButton pending={pending}>ذخیره پروفایل</SubmitButton>
      </div>
    </form>
  );
}
