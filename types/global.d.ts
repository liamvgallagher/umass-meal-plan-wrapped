// This file intentionally left minimal. We prefer picking up types shipped
// with each package (or @types/*). If the build complains about a missing
// type for a specific package, add a targeted declaration for that package
// below (instead of a wildcard) so types remain explicit and maintainable.
// Global module declarations for packages without typing in this repo
declare module 'input-otp' {
	export const OTPInput: any;
	export const OTPInputContext: any;
}
declare module 'react-day-picker';
declare module 'react-resizable-panels';
declare module 'cmdk';
declare module 'vaul';
declare module 'recharts' {
	export type LegendProps = any;
	export type TooltipProps = any;
	export type ResponsiveContainerProps = any;
	export type XAxisProps = any;
	export type YAxisProps = any;
	export type CartesianGridProps = any;
	export type BarProps = any;
	export const ResponsiveContainer: any;
	export const BarChart: any;
	export const Bar: any;
	export const XAxis: any;
	export const YAxis: any;
	export const Tooltip: any;
	export const Legend: any;
	export const CartesianGrid: any;
}
// Use the library's own typings for react-hook-form (installed as a dependency).
// Removed the loose declaration so TypeScript will pick up the real types.
declare module 'tailwind-merge';
declare module 'embla-carousel-react' {
	export type UseEmblaCarouselType = any;
	export default function EmblaCarousel(...args: any[]): any;
	export function useEmblaCarousel(...args: any[]): any;
}
declare module 'next-themes';

// Radix primitives (declare broadly)
declare module '@radix-ui/*';

// If lucide-react types are missing, fall back
declare module 'lucide-react';

// Generic fallback for any module (use sparingly)
declare module '*';
