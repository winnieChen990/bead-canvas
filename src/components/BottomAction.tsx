import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface BottomActionProps {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  variant?: "default" | "secondary";
  className?: string;
}

const BottomAction = ({ children, onClick, disabled, variant = "default", className }: BottomActionProps) => {
  return (
    <div className="fixed bottom-0 left-0 right-0 p-4 pb-6 bg-gradient-to-t from-background via-background to-transparent">
      <Button
        onClick={onClick}
        disabled={disabled}
        size="lg"
        variant={variant}
        className={cn("w-full h-14 text-base font-bold rounded-2xl shadow-lg", className)}
      >
        {children}
      </Button>
    </div>
  );
};

export default BottomAction;
