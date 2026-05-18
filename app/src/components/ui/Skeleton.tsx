import './Skeleton.css';

interface SkeletonProps {
    width?: string | number;
    height?: string | number;
    variant?: 'text' | 'circular' | 'rectangular' | 'rounded';
    className?: string;
}

export const Skeleton = ({
    width = '100%',
    height = '1rem',
    variant = 'text',
    className = '',
}: SkeletonProps) => {
    const style = {
        width: typeof width === 'number' ? `${width}px` : width,
        height: typeof height === 'number' ? `${height}px` : height,
    };

    return (
        <div
            className={`skeleton skeleton-${variant} ${className}`}
            style={style}
            aria-hidden="true"
        />
    );
};

/* Pre-built skeleton components for common use cases */

export const SkeletonText = ({ lines = 3 }: { lines?: number }) => (
    <div className="skeleton-text-group">
        {Array.from({ length: lines }).map((_, i) => (
            <Skeleton
                key={i}
                height="0.875rem"
                width={i === lines - 1 ? '60%' : '100%'}
                variant="text"
            />
        ))}
    </div>
);

export const SkeletonCard = () => (
    <div className="skeleton-card">
        <Skeleton variant="rectangular" height={200} />
        <div className="skeleton-card-body">
            <Skeleton variant="text" height="1.5rem" width="70%" />
            <SkeletonText lines={2} />
            <div className="skeleton-card-footer">
                <Skeleton variant="text" height="1.25rem" width="30%" />
                <Skeleton variant="rounded" height={40} width={100} />
            </div>
        </div>
    </div>
);

export const SkeletonAvatar = ({ size = 48 }: { size?: number }) => (
    <Skeleton variant="circular" width={size} height={size} />
);

export const SkeletonProductGrid = ({ count = 6 }: { count?: number }) => (
    <div className="skeleton-product-grid">
        {Array.from({ length: count }).map((_, i) => (
            <SkeletonCard key={i} />
        ))}
    </div>
);

export default Skeleton;
