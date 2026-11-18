export type PagedResult<T> = {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
};

export type PostSummary = {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  coverImageUrl: string | null;
  tags: string[];
  authorName: string;
  readingTimeMinutes: number;
  publishedAt: string | null;
};

export type PostDetail = PostSummary & {
  content: string;
  updatedAt: string;
};

export type TagCount = { name: string; count: number };

export type AdminPostListItem = {
  id: number;
  title: string;
  slug: string;
  isPublished: boolean;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
};

export type AdminPost = AdminPostListItem & {
  excerpt: string;
  content: string;
  coverImageUrl: string | null;
  authorName: string;
  readingTimeMinutes: number;
};

/** RFC 7807 problem details returned by the API. */
export type ProblemDetails = {
  title?: string;
  status?: number;
  errors?: Record<string, string[]>;
};

export type DayOfWeek = "sunday" | "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday";
export type Accent = "teal" | "sky" | "violet" | "rose" | "amber" | "lime";
export type SessionType = "online" | "inPerson";
export type AppointmentStatus = "pending" | "confirmed" | "cancelled";

export type WorkingHours = { day: DayOfWeek; start: string; end: string };

export type TherapistCard = {
  id: number;
  fullName: string;
  slug: string;
  title: string;
  shortBio: string;
  photoUrl: string | null;
  specialties: string[];
  yearsOfExperience: number;
  sessionMinutes: number;
  sessionFee: number | null;
  offersOnline: boolean;
  offersInPerson: boolean;
  accent: Accent;
};

export type TherapistDetail = TherapistCard & { bio: string; schedule: WorkingHours[] };

export type AdminTherapist = TherapistDetail & { isActive: boolean; displayOrder: number; updatedAt: string };

export type AvailabilityDay = {
  date: string;
  dayOfWeek: DayOfWeek;
  slots: { time: string; available: boolean }[];
};

export type AppointmentCreated = {
  id: number;
  therapistName: string;
  startsAt: string;
  durationMinutes: number;
  sessionType: SessionType;
  status: AppointmentStatus;
};

export type AdminAppointment = {
  id: number;
  therapistId: number;
  therapistName: string;
  startsAt: string;
  durationMinutes: number;
  sessionType: SessionType;
  clientName: string;
  clientPhone: string;
  note: string | null;
  status: AppointmentStatus;
  createdAt: string;
};
