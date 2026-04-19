const PixelLoader = () => {
  const colors = [
    "bg-primary", "bg-secondary", "bg-accent", "bg-pixel",
    "bg-primary", "bg-secondary", "bg-accent", "bg-pixel",
  ];

  return (
    <div className="flex items-center justify-center gap-1.5">
      {colors.map((color, i) => (
        <div
          key={i}
          className={`w-3 h-3 rounded-sm ${color} animate-pixel-bounce`}
          style={{ animationDelay: `${i * 0.08}s` }}
        />
      ))}
    </div>
  );
};

export default PixelLoader;
