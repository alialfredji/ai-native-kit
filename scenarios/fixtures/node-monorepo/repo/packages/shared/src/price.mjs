// price = gross price incl. 25% VAT, in minor units
export const VAT = 0.25;
export const gross = (net) => Math.round(net * (1 + VAT));
