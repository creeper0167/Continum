"use client";

import { useState } from "react";
import { FieldError, inputClass } from "@/components/admin/ui";

type Application = { fullName: string; title: string; license: string };

/** What the admin checks: shared by therapist sign-up and resending a declined application. */
export function ApplicationFields({ initial, errors }: { initial?: Application; errors: Record<string, string[]> }) {
  const [fullName, setFullName] = useState(initial?.fullName ?? "");
  const [title, setTitle] = useState(initial?.title ?? "");
  const [license, setLicense] = useState(initial?.license ?? "");

  return (
    <>
      <label className="block space-y-1.5">
        <span className="text-sm font-medium">نام و نام خانوادگی</span>
        <input
          name="fullName"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          autoComplete="name"
          minLength={3}
          maxLength={100}
          required
          className={inputClass}
        />
        <FieldError messages={errors.fullName} />
      </label>

      <label className="block space-y-1.5">
        <span className="text-sm font-medium">عنوان تخصصی</span>
        <input
          name="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={100}
          placeholder="مثلاً روان‌شناس بالینی"
          required
          className={inputClass}
        />
        <FieldError messages={errors.title} />
      </label>

      <label className="block space-y-1.5">
        <span className="text-sm font-medium">شماره پروانه یا عضویت حرفه‌ای</span>
        <input
          name="license"
          value={license}
          onChange={(e) => setLicense(e.target.value)}
          maxLength={200}
          placeholder="شماره و نام سازمان یا کشور صادرکننده"
          required
          className={inputClass}
        />
        <span className="block text-xs leading-6 text-muted">برای تأیید هویت حرفه‌ای شما بررسی می‌شود و پس از تأیید در پروفایل عمومی شما دیده می‌شود.</span>
        <FieldError messages={errors.license} />
      </label>
    </>
  );
}
