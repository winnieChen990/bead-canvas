import { cn } from "@/lib/utils";

interface ColorLibraryChipProps {
  name: string;
  count: number;
  selected: boolean;
  onSelect: () => void;
}

const ColorLibraryChip = ({ name, count, selected, onSelect }: ColorLibraryChipProps) => {
  return (
    <button
      onClick={onSelect}
      className={cn(
        "shrink-0 px-4 py-2.5 rounded-xl border-2 text-sm font-semibold transition-all whitespace-nowrap",
        selected
          ? "border-primary bg-primary text-primary-foreground shadow-md"
          : "border-border bg-card text-foreground hover:border-muted-foreground/40"
      )}
    >
      <span>{name}</span>
      <span className={cn("ml-1.5 text-xs font-normal", selected ? "text-primary-foreground/80" : "text-muted-foreground")}>
        {count}色
      </span>
    </button>
  );
};

export default ColorLibraryChip;
