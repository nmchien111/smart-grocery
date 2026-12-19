export const generateCodeByName = (name?: string) => {
  if (!name) return "";

  const words = name.trim().split(/\s+/).slice(0, 4);
  const code = words.map((word) => word[0].toUpperCase()).join("");
  return code;
};

export const generateVariantCode = (name: string, variantName: string) => {
  if (!name) return "";
  const baseCode = generateCodeByName(name);
  const variantCode = generateCodeByName(variantName);
  return `${baseCode}-${variantCode}`;
};
