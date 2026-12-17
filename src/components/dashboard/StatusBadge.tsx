import { CheckCircle2, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface StatusBadgeProps {
  completed: boolean;
}

export function StatusBadge({ completed }: StatusBadgeProps) {
  if (completed) {
    return (
      <Badge variant="success">
        <CheckCircle2 className="h-3 w-3" />
        Completed
      </Badge>
    );
  }
  return (
    <Badge variant="warning">
      <Clock className="h-3 w-3" />
      Pending
    </Badge>
  );
}
