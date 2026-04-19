import { cn } from "@/lib/utils";

interface ModeCardProps {
  title: string;
  description: string;
  features: string[];
  selected: boolean;
  onSelect: () => void;
  highlighted?: boolean;
}

const ModeCard = ({ title, description, features, selected, onSelect, highlighted }: ModeCardProps) => {
  return (
    <button
      onClick={onSelect}
      className={cn(
        "w-full text-left rounded-2xl p-5 border-2 transition-all",
        selected
          ? "border-primary bg-primary/5 shadow-md"
          : "border-border bg-card hover:border-muted-foreground/30",
        highlighted && !selected && "border-pixel/40 bg-pixel/5"
      )}
    >
      <div className="flex items-center gap-3 mb-2">
        <div className={cn(
          "w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors",
          selected ? "border-primary" : "border-muted-foreground/40"
        )}>
          {selected && <div className="w-2.5 h-2.5 rounded-full bg-primary" />}
        </div>
        <h3 className="font-bold text-foreground">{title}</h3>
        {highlighted && (
          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-pixel/15 text-pixel">推荐</span>
        )}
      </div>
      <p className="text-sm text-muted-foreground ml-8 mb-2">{description}</p>
      <ul className="ml-8 space-y-1">
        {features.map((f, i) => (
          <li key={i} className="text-xs text-muted-foreground flex items-center gap-1.5">
            <span className="w-1 h-1 rounded-full bg-muted-foreground/40" />
            {f}
          </li>
        ))}
      </ul>
    </button>
  );
};

export default ModeCard;
