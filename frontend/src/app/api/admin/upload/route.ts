import { getToken } from "@/lib/session";
import { forwardUpload } from "@/lib/upload-forward";

/** Image uploads from the admin editors. */
export async function POST(request: Request) {
  return forwardUpload(request, await getToken(), "/api/admin/uploads");
}
