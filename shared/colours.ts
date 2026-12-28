/** The colours a drawing may use. The model sometimes writes the name where the code belongs, which browsers paint black. */
const CODES: Record<string, string> = { ink: '#17132e', indigo: '#2f22c9', marigold: '#ffc21a', sky: '#9bd0ff', leaf: '#2f9e6a', coral: '#f2643d', brown: '#a5683a', white: '#ffffff' };
export const realColours = (svg: string) => svg.replace(/\b(fill|stroke)="\s*#?([a-z]+)\s*"/gi, (all, key: string, name: string) => (CODES[name.toLowerCase()] ? `${key}="${CODES[name.toLowerCase()]}"` : all));
