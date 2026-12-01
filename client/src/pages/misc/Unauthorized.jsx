import { Link } from "react-router";
import { ShieldX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HOME_BY_ROLE, useAuthStore } from "@/store/authStore";
import { EmptyState } from "@/components/common/States";

export default function Unauthorized() {
  const user = useAuthStore((s) => s.user);
  return (
    <div className="mx-auto max-w-2xl px-4 py-20">
      <EmptyState
        icon={ShieldX}
        title="You don't have access to this page"
        description={
          user
            ? "This area belongs to a different type of account."
            : "Log in with the right account to continue."
        }
        action={
          <Button variant="brand" asChild>
            <Link to={user ? HOME_BY_ROLE[user.role] : "/login"}>{user ? "Go to my home" : "Log in"}</Link>
          </Button>
        }
      />
    </div>
  );
}
