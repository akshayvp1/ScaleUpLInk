const LEGEND = [
  { label: "Available", swatch: "bg-card border border-input" },
  { label: "Selected", swatch: "bg-primary" },
  { label: "In progress by others", swatch: "bg-muted border border-dashed border-input" },
  { label: "Sold", swatch: "bg-muted" },
];

/** Colour key shown under the seat grid. */
export function SeatLegend() {
  return (
    <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 border-t border-border pt-6 text-xs text-muted-foreground">
      {LEGEND.map((item) => (
        <div key={item.label} className="flex items-center gap-2">
          <div className={`h-4 w-4 rounded-t-sm ${item.swatch}`} />
          {item.label}
        </div>
      ))}
    </div>
  );
}

export default SeatLegend;
