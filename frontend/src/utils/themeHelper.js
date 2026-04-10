/**
 * JSON object se recursive tarike se CSS Variables generate karta hai.
 * Example: background.primary -> --background-primary
 */
export const applyTheme = (themeData) => {
    const root = document.documentElement;

    const setVariables = (obj, prefix = '-') => {
        Object.keys(obj).forEach((key) => {
            const value = obj[key];
            
            // Agar value ek object hai (nested), toh dubara function call karo
            if (value && typeof value === 'object' && !Array.isArray(value)) {
                setVariables(value, `${prefix}-${key}`);
            } else {
                // Final value ko CSS variable ki tarah set karo
                root.style.setProperty(`${prefix}-${key}`, value);
            }
        });
    };

    setVariables(themeData);
};