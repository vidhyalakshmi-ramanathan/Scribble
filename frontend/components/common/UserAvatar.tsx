import { getAvatarColor, getInitials } from "@/app/lib/avatars";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/tooltip";
import { UserAvatarProps } from "@/app/lib/props";

export default function UserAvatar({
    userID,
    name,
    isOwner = false,
    isYou = false,
    color,
    tooltipText,
}: UserAvatarProps) {
    const tooltip = tooltipText ?? (
        isYou
            ? isOwner
                ? "You (Owner)"
                : "You"
            : isOwner
                ? "Owner"
                : name
    );
    return (
        <Tooltip>
            <TooltipTrigger>
                <Avatar className="h-8 w-8 border-2 border-white">
                    <AvatarFallback
                        className={`text-xs font-semibold text-white ${
                            color ? "" : getAvatarColor(userID)
                        }`}
                        style={color ? { backgroundColor: color } : undefined}
                    >
                        {getInitials(name)}
                    </AvatarFallback>
                </Avatar>
            </TooltipTrigger>

            <TooltipContent>
                <p>{tooltip}</p>
            </TooltipContent>
        </Tooltip>
    );
}