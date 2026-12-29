import AddButton from "./AddButton";

interface FloatingAddButtonProps {
  title?: string;
  onOpenAdd?: () => void;
  overTable?: boolean;
}

const FloatingAddButton: React.FC<FloatingAddButtonProps> = ({ title, onOpenAdd, overTable }) => {
  if (!onOpenAdd) return null;

  // A full-height table keeps its pagination at the bottom, so the button sits above it
  const position = overTable
    ? "bottom-[calc(9rem+env(safe-area-inset-bottom))] md:bottom-20"
    : "bottom-[calc(5rem+env(safe-area-inset-bottom))] md:bottom-6";

  return (
    <div className={`fixed right-4 z-20 md:right-6 ${position}`}>
      <AddButton title={title} className="!h-12 !rounded-full !px-5 shadow-lg" onOpenAdd={onOpenAdd} />
    </div>
  );
};

export default FloatingAddButton;
