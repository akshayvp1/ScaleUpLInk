import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { cn } from "../../lib/utils";
import { initials } from "../../lib/format";

interface UserAvatarProps {
  name?: string | null;
  src?: string | null;
  className?: string;
  /** Adds a highlighted ring (e.g. unseen story). */
  ring?: boolean;
}

export function UserAvatar({ name, src, className, ring = false }: UserAvatarProps) {
  return (
    <Avatar className={cn("size-10", ring && "ring-2 ring-primary ring-offset-2 ring-offset-background", className)}>
      {src ? <AvatarImage src={src} alt={name ?? "User"} className="object-cover" /> : null}
      <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">{initials(name)}</AvatarFallback>
    </Avatar>
  );
}

export default UserAvatar;
