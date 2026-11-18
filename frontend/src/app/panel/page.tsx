import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getUserSession, panelHome } from "@/lib/user-session";

/** proxy.ts normally sends /panel to the right panel; this is the fallback. */
export default function PanelIndex() {
  return (
    <Suspense>
      <ToRolePanel />
    </Suspense>
  );
}

async function ToRolePanel(): Promise<null> {
  const session = await getUserSession();
  redirect(session ? panelHome[session.role] : "/login");
}
