import { RotateCcw } from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { es } from "@/i18n/es";

interface ResetDemoProps {
  onConfirm: () => void;
}

/** Footer action of the customize sheet; asks for confirmation before resetting. */
export function ResetDemo({ onConfirm }: ResetDemoProps) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button type="button" variant="outline">
          <RotateCcw aria-hidden="true" />
          {es.customize.resetButton}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{es.customize.resetTitle}</AlertDialogTitle>
          <AlertDialogDescription>
            {es.customize.resetDescription}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{es.common.cancel}</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>
            {es.customize.resetConfirm}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
