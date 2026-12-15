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

export type TherapistDetail = TherapistCard & {
  bio: string;
  schedule: WorkingHours[];
  approaches: string[];
  languages: string[];
  education: string[];
  license: string;
};

/** Where a therapist's own sign-up stands; therapists the admin adds are approved from the start. */
export type TherapistApproval = "approved" | "pending" | "rejected";

export type AdminTherapist = TherapistDetail & {
  isActive: boolean;
  approval: TherapistApproval;
  rejectionReason: string | null;
  createdAt: string;
  displayOrder: number;
  loginPhone: string | null;
  hasPassword: boolean;
  updatedAt: string;
};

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

// ---------- Accounts and panels ----------

export type UserRole = "client" | "therapist";

export type AccountProfile = {
  role: UserRole;
  id: number;
  fullName: string;
  phone: string;
  memberSince: string;
  /** Clients only: agreed to session transcription. */
  transcriptionConsent: boolean | null;
};

export type ClientAppointment = {
  id: number;
  therapistName: string;
  therapistSlug: string;
  therapistTitle: string;
  therapistAccent: Accent;
  therapistPhotoUrl: string | null;
  startsAt: string;
  durationMinutes: number;
  sessionType: SessionType;
  status: AppointmentStatus;
  note: string | null;
  canCancel: boolean;
  canJoinVideo: boolean;
};

export type JournalEntry = {
  id: number;
  title: string | null;
  content: string;
  mood: number | null;
  createdAt: string;
  updatedAt: string;
};

export type TherapistAppointment = {
  id: number;
  startsAt: string;
  durationMinutes: number;
  sessionType: SessionType;
  status: AppointmentStatus;
  clientId: number | null;
  clientName: string;
  clientPhone: string;
  note: string | null;
  canJoinVideo: boolean;
  /** Clinic-local time the client first entered the video room. */
  clientJoinedAt: string | null;
  transcriptStatus: TranscriptStatus | null;
};

export type TherapistSelf = {
  id: number;
  fullName: string;
  slug: string;
  title: string;
  accent: Accent;
  photoUrl: string | null;
  sessionMinutes: number;
  isActive: boolean;
  approval: TherapistApproval;
  rejectionReason: string | null;
};

export type TherapistDashboard = {
  profile: TherapistSelf;
  todayCount: number;
  pendingCount: number;
  weekCount: number;
  clientCount: number;
  today: TherapistAppointment[];
  pending: TherapistAppointment[];
  upcoming: TherapistAppointment[];
};

export type TherapistClient = {
  id: number;
  fullName: string;
  phone: string;
  sessionCount: number;
  lastSessionAt: string | null;
  nextSessionAt: string | null;
  memberSince: string;
};

export type TherapistNote = { id: number; content: string; createdAt: string };

export type TherapistClientDetail = {
  client: TherapistClient;
  appointments: TherapistAppointment[];
  notes: TherapistNote[];
};

// ---------- Social feed ----------

export type FeedAuthor = Pick<TherapistCard, "id" | "fullName" | "slug" | "title" | "photoUrl" | "accent">;

export type FeedPost = {
  id: number;
  text: string;
  images: string[];
  tags: string[];
  createdAt: string;
  /** «۳ ساعت پیش», worked out on the server so it matches after hydration. */
  ago: string;
  author: FeedAuthor;
  likeCount: number;
  commentCount: number;
  liked: boolean;
  followingAuthor: boolean;
  mine: boolean;
};

export type FeedPage = { items: FeedPost[]; nextBefore: number | null };

/** What a list of posts is filtered by. */
export type FeedQuery = { following?: boolean; tag?: string; therapist?: string };

export type FeedComment = { id: number; text: string; createdAt: string; ago: string; author: FeedAuthor; canDelete: boolean };

export type FeedPostDetail = { post: FeedPost; comments: FeedComment[]; canComment: boolean };

export type FeedSidebar = {
  me: {
    name: string;
    /** Null for clients, like the two counts below. */
    therapist: FeedAuthor | null;
    followingCount: number;
    followerCount: number | null;
    postCount: number | null;
    /** Only therapists who are approved and public. */
    canPost: boolean;
    approval: TherapistApproval | null;
  };
  suggestions: { therapist: FeedAuthor; specialties: string[]; followerCount: number }[];
  topics: TagCount[];
};

export type TherapistSocial = {
  followerCount: number;
  followingCount: number;
  postCount: number;
  isFollowing: boolean;
  isMe: boolean;
};

export type Connection = { therapist: FeedAuthor; isFollowing: boolean };

/** Clients who follow a therapist are only counted, never named. */
export type Connections = { following: Connection[]; followers: Connection[]; clientFollowerCount: number };

export type AdminFeedPost = {
  id: number;
  text: string;
  images: string[];
  createdAt: string;
  author: FeedAuthor;
  likeCount: number;
  comments: { id: number; text: string; createdAt: string; authorName: string }[];
};

// ---------- Video sessions ----------

export type VideoSessionInfo = {
  appointmentId: number;
  role: UserRole;
  therapistName: string;
  therapistAccent: Accent;
  therapistPhotoUrl: string | null;
  clientName: string;
  startsAt: string;
  durationMinutes: number;
  status: AppointmentStatus;
  sessionType: SessionType;
  /** Seconds until the room opens; 0 or less when open. */
  opensInSeconds: number;
  closesInSeconds: number;
  endsInSeconds: number;
  /** Why the session can't be joined at all. */
  blocked: string | null;
  /** The session is recorded for a transcript (the client agreed). */
  transcribed: boolean;
};

export type VideoJoin = {
  serverUrl: string;
  token: string;
  roomName: string;
  identity: string;
  displayName: string;
  otherName: string;
  closesInSeconds: number;
};

// ---------- Transcripts ----------

export type TranscriptStatus = "recording" | "processing" | "ready" | "failed";

export type SessionTranscript = {
  appointmentId: number;
  clientName: string;
  startsAt: string;
  status: TranscriptStatus;
  error: string | null;
  lines: { role: "client" | "therapist"; time: string; offsetSeconds: number; text: string }[];
};
