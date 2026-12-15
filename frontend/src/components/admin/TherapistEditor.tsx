"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { saveTherapist, type FormState } from "@/app/admin/actions";
import { AccentPicker, BackgroundFields, PhotoField, ScheduleEditor, splitLines } from "@/components/therapists/ProfileFields";
import { TherapistCard } from "@/components/therapists/TherapistCard";
import type { Accent, AdminTherapist, WorkingHours } from "@/lib/types";
import { FieldError, inputClass, SubmitButton } from "./ui";

const card = "space-y-4 rounded-2xl bg-white p-5 ring-1 ring-line";

export function TherapistEditor({ therapist }: { therapist?: AdminTherapist }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveTherapist, {});
  const errors = state.fieldErrors ?? {};

  const [fullName, setFullName] = useState(therapist?.fullName ?? "");
  const [slug, setSlug] = useState(therapist?.slug ?? "");
  const [title, setTitle] = useState(therapist?.title ?? "");
  const [shortBio, setShortBio] = useState(therapist?.shortBio ?? "");
  const [bio, setBio] = useState(therapist?.bio ?? "");
  const [photoUrl, setPhotoUrl] = useState(therapist?.photoUrl ?? "");
  const [specialties, setSpecialties] = useState<string[]>(therapist?.specialties ?? []);
  const [approaches, setApproaches] = useState<string[]>(therapist?.approaches ?? []);
  const [languages, setLanguages] = useState<string[]>(therapist?.languages ?? []);
  const [education, setEducation] = useState((therapist?.education ?? []).join("\n"));
  const [license, setLicense] = useState(therapist?.license ?? "");
  const [years, setYears] = useState(String(therapist?.yearsOfExperience ?? 0));
  const [sessionMinutes, setSessionMinutes] = useState(String(therapist?.sessionMinutes ?? 60));
  const [sessionFee, setSessionFee] = useState(therapist?.sessionFee ? String(therapist.sessionFee) : "");
  const [offersOnline, setOffersOnline] = useState(therapist?.offersOnline ?? true);
  const [offersInPerson, setOffersInPerson] = useState(therapist?.offersInPerson ?? false);
  const [accent, setAccent] = useState<Accent>(therapist?.accent ?? "teal");
  const [isActive, setIsActive] = useState(therapist?.isActive ?? true);
  const [displayOrder, setDisplayOrder] = useState(String(therapist?.displayOrder ?? 0));
  const [schedule, setSchedule] = useState<WorkingHours[]>(therapist?.schedule ?? []);
  const [loginPhone, setLoginPhone] = useState(therapist?.loginPhone ?? "");
  const [newPassword, setNewPassword] = useState("");
  const fee = Number(sessionFee.replace(/[^\d]/g, ""));

  return (
    <form action={action} className="grid gap-6 lg:grid-cols-[1fr_21rem]">
      <input type="hidden" name="id" value={therapist?.id ?? ""} />
      <input type="hidden" name="photoUrl" value={photoUrl} />
      <input type="hidden" name="specialties" value={JSON.stringify(specialties)} />
      <input type="hidden" name="approaches" value={JSON.stringify(approaches)} />
      <input type="hidden" name="languages" value={JSON.stringify(languages)} />
      <input type="hidden" name="education" value={JSON.stringify(splitLines(education))} />
      <input type="hidden" name="schedule" value={JSON.stringify(schedule)} />
      <input type="hidden" name="accent" value={accent} />

      <div className="min-w-0 space-y-5">
        {state.error && (
          <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {state.error}
          </p>
        )}

        <section className={card}>
          <h2 className="font-bold">اطلاعات اصلی</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-sm">نام و نام خانوادگی</span>
              <input name="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} required className={inputClass} />
              <FieldError messages={errors.fullName} />
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm">عنوان تخصصی</span>
              <input
                name="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                placeholder="مثلاً روان‌شناس بالینی"
                className={inputClass}
              />
              <FieldError messages={errors.title} />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-sm">معرفی کوتاه (روی کارت)</span>
            <textarea
              name="shortBio"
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
            <textarea
              name="bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={7}
              className={`${inputClass} resize-y leading-7`}
            />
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

          <label className="block space-y-1.5">
            <span className="text-sm">
              پروانه یا عضویت حرفه‌ای <span className="text-muted">(فقط مدیر سایت می‌تواند ویرایش کند)</span>
            </span>
            <input
              name="license"
              value={license}
              onChange={(e) => setLicense(e.target.value)}
              maxLength={200}
              placeholder="مثلاً پروانه سازمان نظام روان‌شناسی، شماره ۱۲۳۴۵"
              className={inputClass}
            />
            <FieldError messages={errors.license} />
          </label>
        </section>

        <section className={card}>
          <h2 className="font-bold">جلسات</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block space-y-1.5">
              <span className="text-sm">سابقه (سال)</span>
              <input name="yearsOfExperience" type="number" min={0} max={60} value={years} onChange={(e) => setYears(e.target.value)} className={inputClass} />
              <FieldError messages={errors.yearsOfExperience} />
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm">مدت هر نوبت (دقیقه)</span>
              <input
                name="sessionMinutes"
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
                name="sessionFee"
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
          <div className="flex flex-wrap gap-6">
            <Check name="offersOnline" label="جلسه آنلاین" checked={offersOnline} onChange={setOffersOnline} />
            <Check name="offersInPerson" label="جلسه حضوری" checked={offersInPerson} onChange={setOffersInPerson} />
          </div>
          <FieldError messages={errors.offersOnline} />
        </section>

        <section className={card}>
          <div>
            <h2 className="font-bold">برنامه هفتگی</h2>
            <p className="mt-1 text-sm text-muted">
              زمان‌های قابل رزرو از این بازه‌ها و مدت هر نوبت ساخته می‌شوند. ساعت‌ها به وقت تهران است.
            </p>
          </div>
          <ScheduleEditor value={schedule} onChange={setSchedule} />
          <FieldError messages={errors.schedule} />
        </section>
      </div>

      <aside className="space-y-5">
        <section className={card}>
          <Check name="isActive" label="نمایش در سایت (فعال)" checked={isActive} onChange={setIsActive} />
          {therapist && therapist.approval !== "approved" && (
            <p className="text-xs leading-6 text-amber-800">
              {therapist.approval === "pending" ? "این درمانگر منتظر تأیید است." : "درخواست این درمانگر رد شده است."} با فعال کردن نمایش، تأیید می‌شود.
            </p>
          )}
          <label className="block space-y-1.5">
            <span className="text-sm">ترتیب نمایش</span>
            <input name="displayOrder" type="number" value={displayOrder} onChange={(e) => setDisplayOrder(e.target.value)} className={inputClass} />
          </label>
          <SubmitButton pending={pending} className="w-full">
            {therapist ? "ذخیره تغییرات" : "افزودن درمانگر"}
          </SubmitButton>
          <Link href="/admin/therapists" className="block text-center text-sm text-muted hover:text-ink">
            انصراف
          </Link>
        </section>

        <section className={card}>
          <div>
            <h2 className="text-sm font-bold">دسترسی به پنل درمانگر</h2>
            <p className="mt-1 text-xs leading-6 text-muted">
              {therapist?.loginPhone
                ? "ورود فعال است. برای قطع دسترسی، شماره را پاک کنید."
                : "با تعیین شماره موبایل و رمز عبور، درمانگر می‌تواند وارد پنل خود شود."}
            </p>
          </div>
          <label className="block space-y-1.5">
            <span className="text-sm">شماره موبایل ورود</span>
            <input
              name="loginPhone"
              value={loginPhone}
              onChange={(e) => setLoginPhone(e.target.value)}
              inputMode="tel"
              autoComplete="off"
              placeholder="۰۹۱۲۳۴۵۶۷۸۹"
              dir="ltr"
              className={`${inputClass} text-right`}
            />
            <FieldError messages={errors.loginPhone} />
          </label>
          {loginPhone.trim() && (
            <label className="block space-y-1.5">
              <span className="text-sm">
                {therapist?.hasPassword ? "رمز عبور جدید (اختیاری)" : "رمز عبور"}
              </span>
              <input
                name="newPassword"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
                minLength={8}
                placeholder={therapist?.hasPassword ? "برای تغییر رمز وارد کنید" : "حداقل ۸ کاراکتر"}
                dir="ltr"
                className={inputClass}
              />
              <FieldError messages={errors.newPassword} />
            </label>
          )}
        </section>

        <section className={card}>
          <h2 className="text-sm font-bold">پیش‌نمایش کارت</h2>
          <div className="pointer-events-none">
            <TherapistCard
              therapist={{
                id: therapist?.id ?? 0,
                fullName: fullName || "نام درمانگر",
                slug: slug || "preview",
                title: title || "عنوان تخصصی",
                shortBio,
                photoUrl: photoUrl || null,
                specialties,
                yearsOfExperience: Number(years) || 0,
                sessionMinutes: Number(sessionMinutes) || 60,
                sessionFee: fee > 0 ? fee : null,
                offersOnline,
                offersInPerson,
                accent,
              }}
            />
          </div>

          <AccentPicker value={accent} onChange={setAccent} />
        </section>

        <section className={card}>
          <h2 className="text-sm font-bold">تصویر</h2>
          <PhotoField value={photoUrl} onChange={setPhotoUrl} />
        </section>

        <section className={card}>
          <label className="block space-y-1.5">
            <span className="text-sm font-bold">نامک (آدرس)</span>
            <input
              name="slug"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="از نام ساخته می‌شود"
              className={inputClass}
            />
            <FieldError messages={errors.slug} />
          </label>
        </section>
      </aside>
    </form>
  );
}

function Check({
  name,
  label,
  checked,
  onChange,
}: {
  name: string;
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm">
      <input
        type="checkbox"
        name={name}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="size-4 accent-brand-600"
      />
      {label}
    </label>
  );
}
