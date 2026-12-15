import { forwardUpload } from "@/lib/upload-forward";
import { getUserToken } from "@/lib/user-session";

/** A therapist uploading a profile photo or an image for a feed post; the API checks the role. */
export async function POST(request: Request) {
  return forwardUpload(request, await getUserToken(), "/api/therapist/profile/photo");
}
