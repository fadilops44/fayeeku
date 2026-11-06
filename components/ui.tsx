import React from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { PaginationState } from '../hooks/usePagination';

/** Standard Tailwind Merge utility */
export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

/** PREMIUM BUTTON COMPONENT */
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
    size?: 'sm' | 'md' | 'lg';
    isLoading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
    className,
    variant = 'primary',
    size = 'md',
    isLoading,
    children,
    ...props
}) => {
    const variants = {
        primary: 'bg-slate-900 text-white hover:bg-slate-800 shadow-lg shadow-slate-200',
        secondary: 'bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-100',
        outline: 'bg-transparent border-2 border-slate-200 text-slate-600 hover:bg-slate-50',
        ghost: 'bg-transparent text-slate-500 hover:bg-slate-50 hover:text-slate-900',
        danger: 'bg-rose-500 text-white hover:bg-rose-600 shadow-lg shadow-rose-100',
    };

    const sizes = {
        sm: 'px-4 py-2 text-xs',
        md: 'px-6 py-3 text-sm',
        lg: 'px-8 py-4 text-base',
    };

    return (
        <button
            className={cn(
                'inline-flex items-center justify-center rounded-2xl font-black uppercase tracking-widest transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none',
                variants[variant],
                sizes[size],
                className
            )}
            disabled={isLoading}
            {...props}
        >
            {isLoading ? (
                <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-current" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
            ) : null}
            {children}
        </button>
    );
};

/** PREMIUM STAT CARD */
interface StatCardProps {
    label: string;
    value: string | number;
    change?: string;
    trend?: 'up' | 'down' | 'neutral';
    icon: React.ReactNode;
    color?: 'blue' | 'emerald' | 'rose' | 'amber' | 'violet' | 'slate';
}

export const StatCard: React.FC<StatCardProps> = ({ label, value, change, trend, icon, color = 'blue' }) => {
    const colorClasses = {
        blue: 'bg-blue-50 text-blue-600 shadow-blue-50',
        emerald: 'bg-emerald-50 text-emerald-600 shadow-emerald-50',
        rose: 'bg-rose-50 text-rose-600 shadow-rose-50',
        amber: 'bg-amber-50 text-amber-600 shadow-amber-50',
        violet: 'bg-violet-50 text-violet-600 shadow-violet-50',
        slate: 'bg-slate-50 text-slate-600 shadow-slate-50',
    };

    const trendClasses = {
        up: 'bg-emerald-50 text-emerald-600',
        down: 'bg-rose-50 text-rose-600',
        neutral: 'bg-slate-50 text-slate-500',
    };

    return (
        <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group">
            <div className="flex justify-between items-start mb-4">
                <div className={cn('w-12 h-12 rounded-2xl flex items-center justify-center text-xl transition-transform group-hover:scale-110 duration-500', colorClasses[color])}>
                    {icon}
                </div>
                {change && (
                    <span className={cn('text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-widest', trend ? trendClasses[trend] : trendClasses.neutral)}>
                        {change}
                    </span>
                )}
            </div>
            <p className="text-slate-500 text-[10px] font-black uppercase tracking-[0.2em]">{label}</p>
            <div className="flex items-baseline gap-1 mt-1">
                <p className="text-2xl font-black text-slate-900 tracking-tight">{value}</p>
            </div>
        </div>
    );
};

/** PREMIUM BADGE */
interface BadgeProps {
    children: React.ReactNode;
    variant?: 'success' | 'error' | 'warning' | 'info' | 'neutral';
}

export const Badge: React.FC<BadgeProps> = ({ children, variant = 'neutral' }) => {
    const styles = {
        success: 'bg-emerald-50 text-emerald-700 border-emerald-100',
        error: 'bg-rose-50 text-rose-700 border-rose-100',
        warning: 'bg-amber-50 text-amber-700 border-amber-100',
        info: 'bg-blue-50 text-blue-700 border-blue-100',
        neutral: 'bg-slate-50 text-slate-600 border-slate-100',
    };

    return (
        <span className={cn('px-3 py-1 rounded-xl text-[9px] font-black uppercase tracking-widest border whitespace-nowrap', styles[variant])}>
            {children}
        </span>
    );
};

/** PREMIUM INPUT */
interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
    label?: string;
    error?: string;
    icon?: React.ReactNode;
}

export const Input: React.FC<InputProps> = ({ label, error, icon, className, ...props }) => {
    return (
        <div className="space-y-2 w-full">
            {label && <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">{label}</label>}
            <div className="relative group">
                {icon && (
                    <div className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-blue-600 transition-colors">
                        {icon}
                    </div>
                )}
                <input
                    className={cn(
                        'w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-6 py-4 text-sm font-bold text-slate-700 outline-none transition-all',
                        'focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-100/50',
                        icon && 'pl-14',
                        error && 'border-rose-500 focus:border-rose-500 focus:ring-rose-100',
                        className
                    )}
                    {...props}
                />
            </div>
            {error && <p className="text-[10px] font-bold text-rose-500 ml-1 uppercase tracking-wider">{error}</p>}
        </div>
    );
};

/** PREMIUM CONFIRMATION MODAL */
interface ConfirmationModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: string;
    message: string;
    confirmLabel?: string;
    cancelLabel?: string;
    variant?: 'danger' | 'info' | 'success';
    icon?: React.ReactNode;
}

export const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
    isOpen,
    onClose,
    onConfirm,
    title,
    message,
    confirmLabel = 'Confirmer',
    cancelLabel = 'Annuler',
    variant = 'info',
    icon
}) => {
    if (!isOpen) return null;

    const variants = {
        danger: {
            bg: 'bg-rose-50',
            iconBg: 'bg-rose-500',
            text: 'text-rose-600',
            btn: 'danger' as const,
            border: 'border-rose-100'
        },
        info: {
            bg: 'bg-blue-50',
            iconBg: 'bg-blue-600',
            text: 'text-blue-600',
            btn: 'primary' as const,
            border: 'border-blue-100'
        },
        success: {
            bg: 'bg-emerald-50',
            iconBg: 'bg-emerald-500',
            text: 'text-emerald-600',
            btn: 'secondary' as const, // secondary is blue in the current theme, maybe primary is better
            border: 'border-emerald-100'
        }
    };

    const current = variants[variant];

    return (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-6 animate-in fade-in duration-300">
            <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-md" onClick={onClose} />
            <div className="bg-white w-full max-w-md rounded-[3rem] shadow-2xl relative z-10 overflow-hidden animate-in zoom-in duration-300 border border-slate-100">
                <div className={cn("p-10 flex flex-col items-center text-center", current.bg)}>
                    <div className={cn("w-20 h-20 rounded-[1.5rem] flex items-center justify-center text-white text-3xl mb-6 shadow-xl", current.iconBg)}>
                        {icon || (variant === 'danger' ? '!' : variant === 'success' ? '✓' : '?')}
                    </div>
                    <h3 className="text-2xl font-black text-slate-900 tracking-tight">{title}</h3>
                    <p className="text-slate-500 mt-4 text-sm font-bold leading-relaxed">{message}</p>
                </div>
                <div className="p-8 bg-white flex flex-col gap-3">
                    <Button variant={current.btn} className="w-full py-5 rounded-2xl" onClick={onConfirm}>
                        {confirmLabel}
                    </Button>
                    <Button variant="ghost" className="w-full py-4 rounded-2xl text-slate-400" onClick={onClose}>
                        {cancelLabel}
                    </Button>
                </div>
            </div>
        </div>
    );
};

/** SIMPLE TOAST SYSTEM */
interface ToastProps {
    message: string;
    type?: 'success' | 'error' | 'info';
    isVisible: boolean;
    onClose: () => void;
}

export const Toast: React.FC<ToastProps> = ({ message, type = 'success', isVisible, onClose }) => {
    React.useEffect(() => {
        if (isVisible) {
            const timer = setTimeout(() => onClose(), 3000);
            return () => clearTimeout(timer);
        }
    }, [isVisible, onClose]);

    if (!isVisible) return null;

    const bgClasses = {
        success: 'bg-emerald-600 shadow-emerald-200',
        error: 'bg-rose-600 shadow-rose-200',
        info: 'bg-slate-900 shadow-slate-200'
    };

    return (
        <div className={cn(
            "fixed bottom-10 left-1/2 -translate-x-1/2 z-[500] px-8 py-4 rounded-2xl text-white font-black text-sm shadow-2xl animate-in slide-in-from-bottom-10 fade-in duration-500",
            bgClasses[type]
        )}>
            <div className="flex items-center gap-3">
                {type === 'success' && <span className="w-5 h-5 bg-white/20 rounded-full flex items-center justify-center text-[10px]">✓</span>}
                {message}
            </div>
        </div>
    );
};

/** PAGINATION — sous une liste découpée par usePagination */
interface PaginationProps extends PaginationState {
    sizes?: number[];
    className?: string;
}

// Numéros affichés : la première, la dernière et les voisines de la page courante ; « … » entre deux trous
function pageNumbers(page: number, pageCount: number): (number | '…')[] {
    const keep = [...new Set([1, page - 1, page, page + 1, pageCount])].filter(p => p >= 1 && p <= pageCount).sort((a, b) => a - b);
    return keep.flatMap((p, i) => (i > 0 && p - keep[i - 1] > 1 ? ['…' as const, p] : [p]));
}

export const Pagination: React.FC<PaginationProps> = ({ page, pageCount, pageSize, total, setPage, setPageSize, sizes = [5, 10, 25, 50], className }) => {
    if (total === 0) return null;
    const from = (page - 1) * pageSize + 1;
    const to = Math.min(page * pageSize, total);
    const arrow = 'w-9 h-9 rounded-xl flex items-center justify-center font-black text-slate-500 hover:bg-slate-100 disabled:opacity-30 disabled:hover:bg-transparent';

    return (
        <nav aria-label="Pagination" className={cn('flex flex-wrap items-center justify-between gap-4 px-6 py-5 text-xs font-bold text-slate-500', className)}>
            <span>{from}–{to} sur {total}</span>
            <div className="flex items-center gap-1">
                <button type="button" className={arrow} disabled={page === 1} onClick={() => setPage(page - 1)} aria-label="Page précédente">‹</button>
                {pageNumbers(page, pageCount).map((p, i) => p === '…'
                    ? <span key={`e${i}`} className="w-9 text-center text-slate-300">…</span>
                    : (
                        <button
                            key={p}
                            type="button"
                            onClick={() => setPage(p)}
                            aria-current={p === page ? 'page' : undefined}
                            className={cn('min-w-9 h-9 px-2 rounded-xl font-black', p === page ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-100')}
                        >
                            {p}
                        </button>
                    ))}
                <button type="button" className={arrow} disabled={page === pageCount} onClick={() => setPage(page + 1)} aria-label="Page suivante">›</button>
            </div>
            <label className="flex items-center gap-2">
                Par page
                <select value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))} className="bg-slate-50 border border-slate-100 rounded-xl px-3 py-2 font-black text-slate-700">
                    {sizes.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
            </label>
        </nav>
    );
};
