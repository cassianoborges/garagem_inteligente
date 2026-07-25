interface ChipSelectProps {
  label: string;
  options: string[];
  value: string;
  onChange: (val: string) => void;
}

export default function ChipSelect({ label, options, value, onChange }: ChipSelectProps) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium text-white/70 pl-1">{label}</span>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(value === opt ? '' : opt)}
            className={`px-3 py-2 rounded-xl text-sm font-medium border transition-all tap-scale ${
              value === opt
                ? 'bg-brand-600/30 border-brand-500 text-brand-300'
                : 'bg-surface-700 border-surface-500 text-white/60 hover:text-white hover:border-surface-400'
            }`}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

interface MultiChipSelectProps {
  label: string;
  options: string[];
  value: string[];
  onChange: (val: string[]) => void;
}

export function MultiChipSelect({ label, options, value, onChange }: MultiChipSelectProps) {
  const toggle = (opt: string) => {
    if (value.includes(opt)) {
      onChange(value.filter((v) => v !== opt));
    } else {
      onChange([...value, opt]);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium text-white/70 pl-1">{label}</span>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => toggle(opt)}
            className={`px-3 py-2 rounded-xl text-sm font-medium border transition-all tap-scale ${
              value.includes(opt)
                ? 'bg-brand-600/30 border-brand-500 text-brand-300'
                : 'bg-surface-700 border-surface-500 text-white/60 hover:text-white hover:border-surface-400'
            }`}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}
