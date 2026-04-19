import { Link } from "react-router-dom";
import { Grid3X3, ChevronLeft } from "lucide-react";

interface AppHeaderProps {
  title?: string;
  showBack?: boolean;
  backTo?: string;
  rightAction?: React.ReactNode;
}

const AppHeader = ({ title, showBack, backTo = "/", rightAction }: AppHeaderProps) => {
  return (
    <header className="sticky top-0 z-50 bg-card/80 backdrop-blur-md border-b px-4 py-3 flex items-center justify-between">
      <div className="flex items-center gap-2">
        {showBack ? (
          <Link to={backTo} className="p-1 -ml-1 text-muted-foreground hover:text-foreground transition-colors">
            <ChevronLeft className="w-6 h-6" />
          </Link>
        ) : (
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <Grid3X3 className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-bold text-lg text-foreground">Bead Pattern</span>
          </Link>
        )}
        {title && <h1 className="font-semibold text-foreground">{title}</h1>}
      </div>
      {rightAction || (
        !showBack && (
          <Link to="/projects" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
            我的作品
          </Link>
        )
      )}
    </header>
  );
};

export default AppHeader;
