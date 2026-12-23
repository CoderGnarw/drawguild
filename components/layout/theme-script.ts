/**
 * Runs before the first paint. It sets the theme, so the page never flashes in
 * the wrong one, and marks returning learners, so the home page can show their
 * dashboard straight away and not the introduction.
 */
export const themeScript = `try{var p=JSON.parse(localStorage.getItem("drawguild:progress")),d=document.documentElement.dataset,t=p.settings.theme;if(t==="light"||t==="dark")d.theme=t;if(p.profile||Object.keys(p.lessons).length)d.returning=""}catch(e){}`;
