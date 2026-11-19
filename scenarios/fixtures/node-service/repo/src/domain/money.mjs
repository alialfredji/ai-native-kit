// Money is stored in minor units (öre/cents) everywhere.
export const toMinor = (major) => Math.round(major * 100);
export const fromMinor = (minor) => minor / 100;
