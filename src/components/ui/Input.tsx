import { InputHTMLAttributes, forwardRef, ReactNode } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: ReactNode;
  hint?: string;
}

const Input = forwardRef<HTMLInputElement, InputProps>(({
  label,
  error,
  icon,
  hint,
  className = '',
  ...props
}, ref) => {
  return (
    <div className="flex flex-col gap-1.5 w-full">
      {label && (
        <label className="text-sm font-medium text-white/70 pl-1">
          {label}
        </label>
      )}
      <div className="relative">
        {icon && (
          <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40 pointer-events-none">
            {icon}
          </div>
        )}
        <input
          ref={ref}
          className={`
            w-full h-12 px-4
            ${icon ? 'pl-10' : ''}
            bg-surface-700 border border-surface-500 rounded-xl
            text-white placeholder-white/30 text-sm
            focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20
            transition-all duration-150
            ${error ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20' : ''}
            ${className}
          `}
          {...props}
        />
      </div>
      {error && <p className="text-xs text-red-400 pl-1">{error}</p>}
      {hint && !error && <p className="text-xs text-white/30 pl-1">{hint}</p>}
    </div>
  );
});

Input.displayName = 'Input';
export default Input;
