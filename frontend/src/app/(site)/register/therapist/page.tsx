import type { Metadata } from "next";
import { AuthCard } from "@/components/account/AuthCard";
import { TherapistSignUpForm } from "@/components/account/TherapistSignUpForm";

export const metadata: Metadata = {
  title: "عضویت درمانگران",
  description: "به شبکه درمانگران کانتینوم بپیوندید: بنویسید، با همکاران در ارتباط باشید و مراجع بپذیرید.",
};

export default function TherapistRegisterPage() {
  return (
    <AuthCard
      title="عضویت درمانگران"
      subtitle="بنویسید، با همکاران در ارتباط باشید و مراجع بپذیرید. پس از ثبت‌نام، مدیر سایت اطلاعات شما را بررسی می‌کند و بعد از تأیید، پروفایلتان نمایش داده می‌شود."
    >
      <TherapistSignUpForm />
    </AuthCard>
  );
}
