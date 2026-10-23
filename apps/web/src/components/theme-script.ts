export const themeStorageKey = "aetos-theme";

/**
 * Runs in <head> before first paint so every screen opens in the saved theme
 * without a flash. ThemeToggle applies the same classes when it changes.
 */
export const themeScript = `(function(){try{var t=localStorage.getItem("${themeStorageKey}");var c=document.documentElement.classList;c.remove("light","dark");c.add(t==="dark"?"dark":"light")}catch(e){}})()`;
