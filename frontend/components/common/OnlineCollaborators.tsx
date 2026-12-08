import { OnlineCollaboratorsProps } from "@/app/lib/props";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../ui/tooltip";
import UserAvatar from "./UserAvatar";

export default function OnlineCollaborators({
    collaborators,
    max = 4,
}: OnlineCollaboratorsProps) {
    const visibleCollaborators = collaborators.slice(0, max);
    const remaining = collaborators.length - visibleCollaborators.length;

    return (
        <TooltipProvider>
            <div
                className="flex items-center -space-x-2"
                aria-label="Online collaborators"
            >
                {visibleCollaborators.map((collaborator) => (
                    <UserAvatar
                        key={collaborator.userID}
                        userID={collaborator.userID}
                        name={collaborator.name}
                        color={collaborator.color}
                        tooltipText={collaborator.name}
                    />
                ))}
                {remaining > 0 && (
                    <Tooltip>
                        <TooltipTrigger>
                            <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-slate-200 text-xs font-semibold text-slate-700">
                                +{remaining}
                            </div>
                        </TooltipTrigger>

                        <TooltipContent>
                            <p>{remaining} more online</p>
                        </TooltipContent>
                    </Tooltip>
                )}
            </div>
        </TooltipProvider>
    );
}