// The dictionary is loaded from a URL, which a filesystem path join would mangle.
export const join = (base: string, file: string): string => `${base.replace(/\/+$/, "")}/${file}`;
export default { join };
